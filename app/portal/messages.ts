import type { LoginErrorCode } from '@/server/domain/auth';

const MESSAGES: Record<LoginErrorCode, string> = {
  INVALID_CREDENTIALS: 'El correo o la contraseña no son correctos.',
  NOT_CONFIRMED:
    'Todavía no confirmaste tu correo. Buscá el código que te enviamos o volvé a registrarte para recibir uno nuevo.',
  NOT_ACTIVE: 'Tu cuenta todavía no está habilitada. Escribinos y la revisamos.',
  TOO_MANY_ATTEMPTS: 'Hiciste demasiados intentos. Esperá unos minutos y volvé a probar.',
  UNKNOWN: 'Hubo un problema técnico. Probá de nuevo en unos minutos.'
};

export function loginErrorMessage(code: LoginErrorCode): string {
  return MESSAGES[code];
}
