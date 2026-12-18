import 'server-only';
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

export function getRegistrationService(): RegistrationService {
  registrationService ??= createRegistrationService({
    identity: createCognitoIdentityProvider(getCognitoConfig()),
    professionals: createPostgresProfessionalRepository(getPool()),
    logger: console
  });
  return registrationService;
}
