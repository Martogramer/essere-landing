/**
 * Dominio: ingreso (login) de profesionales.
 * Sin dependencias externas: se puede probar sin AWS ni base de datos.
 */
import { validateEmailInput, type FieldErrors, type Validated } from './registration';

export type LoginErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'NOT_CONFIRMED'
  | 'NOT_ACTIVE'
  | 'TOO_MANY_ATTEMPTS'
  | 'UNKNOWN';

export class LoginError extends Error {
  readonly code: LoginErrorCode;

  constructor(code: LoginErrorCode, options?: { cause?: unknown }) {
    super(code, options);
    this.name = 'LoginError';
    this.code = code;
  }
}

const PASSWORD_MAX = 99;

export function validateLoginInput(raw: {
  email: string;
  password: string;
}): Validated<{ email: string; password: string }> {
  const fieldErrors: FieldErrors = {};

  const emailCheck = validateEmailInput(raw.email);
  if (!emailCheck.ok) fieldErrors.email = emailCheck.fieldErrors.email;

  // No se dan pistas sobre la política de contraseñas: solo se pide que exista.
  if (raw.password.length === 0) {
    fieldErrors.password = 'Ingresá tu contraseña.';
  } else if (raw.password.length > PASSWORD_MAX) {
    fieldErrors.password = 'La contraseña es demasiado larga.';
  }

  if (!emailCheck.ok || Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  return { ok: true, value: { email: emailCheck.value.email, password: raw.password } };
}
