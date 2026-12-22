import 'server-only';
import { createLoginService, type LoginService } from './application/login-service';
import { createRegistrationService, type RegistrationService } from './application/registration-service';
import { getCognitoConfig } from './config';
import { createCognitoIdentityProvider } from './infrastructure/cognito-identity-provider';
import { getPool } from './infrastructure/postgres';
import { createPostgresProfessionalRepository } from './infrastructure/postgres-professional-repository';

/**
 * Punto único donde se eligen las implementaciones reales (Cognito + PostgreSQL).
 * Es lo único que habría que tocar para cambiar de proveedor.
 */
let registrationService: RegistrationService | undefined;
let loginService: LoginService | undefined;

export function getProfessionals() {
  return createPostgresProfessionalRepository(getPool());
}

export function getRegistrationService(): RegistrationService {
  registrationService ??= createRegistrationService({
    identity: createCognitoIdentityProvider(getCognitoConfig()),
    professionals: getProfessionals(),
    logger: console
  });
  return registrationService;
}

export function getLoginService(): LoginService {
  loginService ??= createLoginService({
    authenticator: createCognitoIdentityProvider(getCognitoConfig()),
    professionals: getProfessionals(),
    logger: console
  });
  return loginService;
}
