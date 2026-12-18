import 'server-only';
import { createHmac } from 'node:crypto';
import {
  CognitoIdentityProviderClient,
  ConfirmSignUpCommand,
  ResendConfirmationCodeCommand,
  SignUpCommand
} from '@aws-sdk/client-cognito-identity-provider';
import type { IdentityProvider } from '../application/ports';
import { RegistrationError } from '../domain/registration';
import { toRegistrationError } from './cognito-errors';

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
}): IdentityProvider {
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
