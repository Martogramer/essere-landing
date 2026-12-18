import type { RegistrationErrorCode } from '@/server/domain/registration';

/** Textos para mostrar al usuario según el código de error del dominio. */
const MESSAGES: Record<RegistrationErrorCode, string> = {
  EMAIL_IN_USE: 'Ese correo ya está registrado.',
  INVALID_PASSWORD:
    'La contraseña no cumple los requisitos: al menos 8 caracteres, con mayúscula, minúscula, número y un símbolo.',
  INVALID_CODE: 'El código no es correcto. Revisalo y probá de nuevo.',
  CODE_EXPIRED: 'El código venció. Pedí uno nuevo con "Reenviar código".',
  TOO_MANY_ATTEMPTS: 'Hiciste demasiados intentos. Esperá unos minutos y volvé a probar.',
  USER_NOT_FOUND: 'No encontramos un registro pendiente con ese correo.',
  ALREADY_CONFIRMED: 'Ese correo ya fue confirmado.',
  INVALID_INPUT: 'Revisá los datos que ingresaste.',
  UNKNOWN: 'Hubo un problema técnico. Probá de nuevo en unos minutos.'
};

export function errorMessage(code: RegistrationErrorCode): string {
  return MESSAGES[code];
}
