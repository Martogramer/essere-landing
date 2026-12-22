import { LoginError } from '../domain/auth';
import { RegistrationError } from '../domain/registration';

/**
 * Traduce las excepciones de Cognito a códigos de dominio.
 * Está separado del adaptador para poder probarlo sin el SDK de AWS.
 */
export function toRegistrationError(err: unknown): RegistrationError {
  if (err instanceof RegistrationError) return err;

  const name = readString(err, 'name');
  const message = readString(err, 'message');

  switch (name) {
    case 'UsernameExistsException':
      return new RegistrationError('EMAIL_IN_USE', { cause: err });
    case 'InvalidPasswordException':
      return new RegistrationError('INVALID_PASSWORD', { cause: err });
    case 'CodeMismatchException':
      return new RegistrationError('INVALID_CODE', { cause: err });
    case 'ExpiredCodeException':
      return new RegistrationError('CODE_EXPIRED', { cause: err });
    case 'LimitExceededException':
    case 'TooManyRequestsException':
    case 'TooManyFailedAttemptsException':
      return new RegistrationError('TOO_MANY_ATTEMPTS', { cause: err });
    case 'UserNotFoundException':
      return new RegistrationError('USER_NOT_FOUND', { cause: err });
    case 'NotAuthorizedException':
    case 'InvalidParameterException':
      // Cognito avisa que el usuario ya está confirmado con estos mensajes:
      //  - ConfirmSignUp:            "User cannot be confirmed. Current status is CONFIRMED"
      //  - ResendConfirmationCode:   "User is already confirmed."
      if (/already confirmed|status is CONFIRMED/i.test(message)) {
        return new RegistrationError('ALREADY_CONFIRMED', { cause: err });
      }
      if (/password/i.test(message)) {
        return new RegistrationError('INVALID_PASSWORD', { cause: err });
      }
      return new RegistrationError(
        name === 'InvalidParameterException' ? 'INVALID_INPUT' : 'UNKNOWN',
        { cause: err }
      );
    default:
      return new RegistrationError('UNKNOWN', { cause: err });
  }
}

/** Traduce las excepciones de Cognito al iniciar sesión (InitiateAuth). */
export function toLoginError(err: unknown): LoginError {
  if (err instanceof LoginError) return err;

  const name = readString(err, 'name');
  const message = readString(err, 'message');

  switch (name) {
    case 'UserNotFoundException':
      // Igual que una contraseña incorrecta: no se revela si el correo existe.
      return new LoginError('INVALID_CREDENTIALS', { cause: err });
    case 'NotAuthorizedException':
      if (/attempts exceeded/i.test(message)) {
        return new LoginError('TOO_MANY_ATTEMPTS', { cause: err });
      }
      if (/disabled/i.test(message)) return new LoginError('NOT_ACTIVE', { cause: err });
      return new LoginError('INVALID_CREDENTIALS', { cause: err });
    case 'UserNotConfirmedException':
      return new LoginError('NOT_CONFIRMED', { cause: err });
    case 'TooManyRequestsException':
    case 'LimitExceededException':
    case 'TooManyFailedAttemptsException':
      return new LoginError('TOO_MANY_ATTEMPTS', { cause: err });
    default:
      // Incluye "USER_PASSWORD_AUTH flow not enabled for this client".
      return new LoginError('UNKNOWN', { cause: err });
  }
}

function readString(value: unknown, key: 'name' | 'message'): string {
  if (typeof value === 'object' && value !== null && key in value) {
    const field = (value as Record<string, unknown>)[key];
    return typeof field === 'string' ? field : '';
  }
  return '';
}
