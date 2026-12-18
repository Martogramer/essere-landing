import {
  RegistrationError,
  validateConfirmationInput,
  validateEmailInput,
  validateRegistrationInput,
  type FieldErrors,
  type RegistrationErrorCode
} from '../domain/registration';
import type { IdentityProvider, Logger, ProfessionalRepository } from './ports';

type Failure = {
  ok: false;
  fieldErrors?: FieldErrors;
  error?: RegistrationErrorCode;
};

export type RegisterResult = { ok: true; email: string } | Failure;
export type ConfirmResult = { ok: true } | Failure;
export type ResendResult = { ok: true } | Failure;

export type RegistrationService = ReturnType<typeof createRegistrationService>;

function hasCode(err: unknown, code: RegistrationErrorCode): boolean {
  return err instanceof RegistrationError && err.code === code;
}

/**
 * Casos de uso del registro de profesionales.
 *
 * Orden de las operaciones en `register` (pensado para que un fallo a mitad
 * de camino no deje al usuario trabado):
 *   1. Guardar el perfil pendiente en la base. Si la base no responde se corta
 *      acá y no se crea nada en Cognito, así el reintento es limpio.
 *   2. Crear el usuario en Cognito (envía el mail con el código).
 *   3. Guardar el sub de Cognito en el perfil. Si esto falla no se corta el
 *      flujo: el sub se puede completar después.
 */
export function createRegistrationService(deps: {
  identity: IdentityProvider;
  professionals: ProfessionalRepository;
  logger: Logger;
}) {
  const { identity, professionals, logger } = deps;

  function failure(context: string, err: unknown): Failure {
    if (err instanceof RegistrationError) {
      if (err.code === 'UNKNOWN') {
        logger.error(`${context}: error del proveedor de identidad`, err.cause ?? err);
      }
      return { ok: false, error: err.code };
    }
    logger.error(`${context}: error inesperado`, err);
    return { ok: false, error: 'UNKNOWN' };
  }

  async function register(raw: {
    email: string;
    fullName: string;
    password: string;
  }): Promise<RegisterResult> {
    const parsed = validateRegistrationInput(raw);
    if (!parsed.ok) return { ok: false, fieldErrors: parsed.fieldErrors };
    const { email, fullName, password } = parsed.value;

    try {
      await professionals.upsertPending({ email, fullName });

      let subject: string | undefined;
      try {
        ({ subject } = await identity.signUp({ email, fullName, password }));
      } catch (err) {
        if (!hasCode(err, 'EMAIL_IN_USE')) throw err;
        // Ya existe en Cognito. Si quedó sin confirmar (perdió el mail, cerró
        // la pestaña), le reenviamos el código. Si ya está confirmado, es un
        // correo ya registrado.
        try {
          await identity.resendConfirmationCode(email);
        } catch (resendErr) {
          if (hasCode(resendErr, 'ALREADY_CONFIRMED')) {
            throw new RegistrationError('EMAIL_IN_USE', { cause: resendErr });
          }
          throw resendErr;
        }
      }

      if (subject) {
        try {
          await professionals.attachSubject(email, subject);
        } catch (err) {
          logger.error('registro: no se pudo guardar el sub de Cognito', err);
        }
      }

      return { ok: true, email };
    } catch (err) {
      return failure('registro', err);
    }
  }

  async function confirm(raw: {
    email: string;
    code: string;
  }): Promise<ConfirmResult> {
    const parsed = validateConfirmationInput(raw);
    if (!parsed.ok) return { ok: false, fieldErrors: parsed.fieldErrors };
    const { email, code } = parsed.value;

    try {
      try {
        await identity.confirmSignUp(email, code);
      } catch (err) {
        // Si ya estaba confirmado en Cognito seguimos: así un reintento
        // después de un fallo de la base termina de dejar el perfil ACTIVE.
        if (!hasCode(err, 'ALREADY_CONFIRMED')) throw err;
      }

      const found = await professionals.markConfirmed(email);
      if (!found) {
        logger.warn('confirmación: el usuario existe en Cognito pero no hay perfil en la base');
      }
      return { ok: true };
    } catch (err) {
      return failure('confirmación', err);
    }
  }

  async function resend(rawEmail: string): Promise<ResendResult> {
    const parsed = validateEmailInput(rawEmail);
    if (!parsed.ok) return { ok: false, fieldErrors: parsed.fieldErrors };

    try {
      await identity.resendConfirmationCode(parsed.value.email);
      return { ok: true };
    } catch (err) {
      return failure('reenvío', err);
    }
  }

  return { register, confirm, resend };
}
