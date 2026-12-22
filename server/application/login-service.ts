import {
  LoginError,
  validateLoginInput,
  type LoginErrorCode
} from '../domain/auth';
import type { Professional } from '../domain/professional';
import type { FieldErrors } from '../domain/registration';
import type {
  Logger,
  PasswordAuthenticator,
  ProfessionalReader,
  ProfessionalRepository
} from './ports';

export type LoginResult =
  | { ok: true; professional: Professional }
  | { ok: false; fieldErrors?: FieldErrors; error?: LoginErrorCode };

export type LoginService = ReturnType<typeof createLoginService>;

/**
 * Caso de uso: ingresar con email + contraseña.
 *
 * Cognito verifica la contraseña; la base de ESSERE decide si el profesional
 * está habilitado (status ACTIVE) y aporta el rol. Si Cognito lo confirma pero
 * la base quedó en PENDING_CONFIRMATION (falló una actualización al registrarse),
 * se corrige acá: que Cognito acepte la contraseña prueba que el mail se confirmó.
 */
export function createLoginService(deps: {
  authenticator: PasswordAuthenticator;
  professionals: ProfessionalRepository & ProfessionalReader;
  logger: Logger;
}) {
  const { authenticator, professionals, logger } = deps;

  return {
    async login(raw: { email: string; password: string }): Promise<LoginResult> {
      const parsed = validateLoginInput(raw);
      if (!parsed.ok) return { ok: false, fieldErrors: parsed.fieldErrors };
      const { email, password } = parsed.value;

      let subject: string | undefined;
      try {
        ({ subject } = await authenticator.signIn(email, password));
      } catch (err) {
        if (err instanceof LoginError) {
          if (err.code === 'UNKNOWN') logger.error('login: error del proveedor de identidad', err.cause ?? err);
          return { ok: false, error: err.code };
        }
        logger.error('login: error inesperado', err);
        return { ok: false, error: 'UNKNOWN' };
      }

      try {
        let professional = await professionals.findByEmail(email);
        if (!professional) {
          // Existe en Cognito pero no en la base: no se le da acceso.
          logger.warn('login: usuario de Cognito sin perfil en la base');
          return { ok: false, error: 'NOT_ACTIVE' };
        }

        if (professional.status === 'PENDING_CONFIRMATION') {
          await professionals.markConfirmed(email);
          professional = (await professionals.findByEmail(email)) ?? professional;
        }
        if (professional.status !== 'ACTIVE') return { ok: false, error: 'NOT_ACTIVE' };

        if (subject) {
          await professionals.attachSubject(email, subject).catch((err) => {
            logger.warn('login: no se pudo guardar el sub de Cognito', err);
          });
        }
        return { ok: true, professional };
      } catch (err) {
        logger.error('login: error al leer el profesional', err);
        return { ok: false, error: 'UNKNOWN' };
      }
    }
  };
}
