import 'server-only';
import { createHmac } from 'node:crypto';
import {
  CognitoIdentityProviderClient,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  ResendConfirmationCodeCommand,
  SignUpCommand
} from '@aws-sdk/client-cognito-identity-provider';
import type { IdentityProvider, PasswordAuthenticator } from '../application/ports';
import { LoginError } from '../domain/auth';
import { RegistrationError } from '../domain/registration';
import { toLoginError, toRegistrationError } from './cognito-errors';

/**
 * Adaptador de Amazon Cognito (user pool).
 *
 * SignUp, ConfirmSignUp y ResendConfirmationCode son operaciones públicas de
 * Cognito: no requieren credenciales de AWS. Alcanza con el ID del app client
 * (y su secret, si tiene).
 */
export function createCognitoIdentityProvider(config: {
  region: string;
  clientId: string;
  clientSecret?: string;
}): IdentityProvider & PasswordAuthenticator {
  const client = new CognitoIdentityProviderClient({ region: config.region });

  // Si el app client tiene secret, Cognito exige este hash en cada llamada.
  function secretHash(username: string): string | undefined {
    if (!config.clientSecret) return undefined;
    return createHmac('sha256', config.clientSecret)
      .update(username + config.clientId)
      .digest('base64');
  }

  async function call<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (err) {
      throw toRegistrationError(err);
    }
  }

  return {
    /**
     * Ingreso con email + contraseña (flujo USER_PASSWORD_AUTH, que hay que
     * habilitar en el app client). Es una operación pública: no usa
     * credenciales de AWS. Los tokens de Cognito no se guardan: la sesión de
     * ESSERE es propia (ver server/session.ts).
     */
    async signIn(email, password) {
      try {
        const result = await client.send(
          new InitiateAuthCommand({
            ClientId: config.clientId,
            AuthFlow: 'USER_PASSWORD_AUTH',
            AuthParameters: {
              USERNAME: email,
              PASSWORD: password,
              ...(config.clientSecret ? { SECRET_HASH: secretHash(email) as string } : {})
            }
          })
        );
        // Si Cognito pide un desafío (cambio de contraseña, MFA) todavía no está soportado.
        if (!result.AuthenticationResult) {
          throw new LoginError('UNKNOWN', {
            cause: new Error(`Desafío de Cognito sin soporte: ${result.ChallengeName ?? 'desconocido'}`)
          });
        }
        return { subject: subjectFromIdToken(result.AuthenticationResult.IdToken) };
      } catch (err) {
        throw toLoginError(err);
      }
    },

    async signUp({ email, fullName, password }) {
      const result = await call(() =>
        client.send(
          new SignUpCommand({
            ClientId: config.clientId,
            Username: email,
            Password: password,
            SecretHash: secretHash(email),
            UserAttributes: [
              { Name: 'email', Value: email },
              { Name: 'name', Value: fullName }
            ]
          })
        )
      );
      if (!result.UserSub) {
        throw new RegistrationError('UNKNOWN', {
          cause: new Error('Cognito no devolvió UserSub')
        });
      }
      return { subject: result.UserSub };
    },

    async confirmSignUp(email, code) {
      await call(() =>
        client.send(
          new ConfirmSignUpCommand({
            ClientId: config.clientId,
            Username: email,
            ConfirmationCode: code,
            SecretHash: secretHash(email)
          })
        )
      );
    },

    async resendConfirmationCode(email) {
      await call(() =>
        client.send(
          new ResendConfirmationCodeCommand({
            ClientId: config.clientId,
            Username: email,
            SecretHash: secretHash(email)
          })
        )
      );
    }
  };
}

/** Lee el "sub" del ID token. Llegó directo de Cognito por TLS, no hace falta verificar la firma. */
function subjectFromIdToken(token: string | undefined): string | undefined {
  try {
    const payload = token?.split('.')[1];
    if (!payload) return undefined;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub?: unknown };
    return typeof claims.sub === 'string' ? claims.sub : undefined;
  } catch {
    return undefined;
  }
}
