/**
 * Dominio: reglas del registro de profesionales.
 * Sin dependencias externas: se puede probar sin AWS ni base de datos.
 */

export type RegistrationErrorCode =
  | 'EMAIL_IN_USE'
  | 'INVALID_PASSWORD'
  | 'INVALID_CODE'
  | 'CODE_EXPIRED'
  | 'TOO_MANY_ATTEMPTS'
  | 'USER_NOT_FOUND'
  | 'ALREADY_CONFIRMED'
  | 'INVALID_INPUT'
  | 'UNKNOWN';

export class RegistrationError extends Error {
  readonly code: RegistrationErrorCode;

  constructor(code: RegistrationErrorCode, options?: { cause?: unknown }) {
    super(code, options);
    this.name = 'RegistrationError';
    this.code = code;
  }
}

export type FieldName = 'email' | 'fullName' | 'password' | 'code';
export type FieldErrors = Partial<Record<FieldName, string>>;

export type Validated<T> =
  | { ok: true; value: T }
  | { ok: false; fieldErrors: FieldErrors };

export type RegistrationInput = {
  email: string;
  fullName: string;
  password: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_PATTERN = /^\d{6}$/;

// Cognito acepta contraseñas de hasta 99 caracteres.
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 99;
const NAME_MIN = 2;
const NAME_MAX = 100;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function checkEmail(raw: string): { email: string } | { error: string } {
  const email = normalizeEmail(raw);
  if (!email) return { error: 'Ingresá tu correo electrónico.' };
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { error: 'Ingresá un correo válido.' };
  }
  return { email };
}

export function validateRegistrationInput(raw: {
  email: string;
  fullName: string;
  password: string;
}): Validated<RegistrationInput> {
  const fieldErrors: FieldErrors = {};

  const emailCheck = checkEmail(raw.email);
  if ('error' in emailCheck) fieldErrors.email = emailCheck.error;

  const fullName = raw.fullName.trim().replace(/\s+/g, ' ');
  if (fullName.length < NAME_MIN) {
    fieldErrors.fullName = 'Ingresá tu nombre y apellido.';
  } else if (fullName.length > NAME_MAX) {
    fieldErrors.fullName = 'El nombre es demasiado largo.';
  }

  // La contraseña no se recorta ni se normaliza: se envía tal cual.
  if (raw.password.length < PASSWORD_MIN) {
    fieldErrors.password = `Usá al menos ${PASSWORD_MIN} caracteres.`;
  } else if (raw.password.length > PASSWORD_MAX) {
    fieldErrors.password = `Usá como máximo ${PASSWORD_MAX} caracteres.`;
  }

  if (Object.keys(fieldErrors).length > 0 || 'error' in emailCheck) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    value: { email: emailCheck.email, fullName, password: raw.password }
  };
}

export function validateEmailInput(raw: string): Validated<{ email: string }> {
  const check = checkEmail(raw);
  if ('error' in check) return { ok: false, fieldErrors: { email: check.error } };
  return { ok: true, value: { email: check.email } };
}

export function validateConfirmationInput(raw: {
  email: string;
  code: string;
}): Validated<{ email: string; code: string }> {
  const fieldErrors: FieldErrors = {};

  const emailCheck = checkEmail(raw.email);
  if ('error' in emailCheck) fieldErrors.email = emailCheck.error;

  const code = raw.code.replace(/\s+/g, '');
  if (!CODE_PATTERN.test(code)) {
    fieldErrors.code = 'El código tiene 6 números.';
  }

  if (Object.keys(fieldErrors).length > 0 || 'error' in emailCheck) {
    return { ok: false, fieldErrors };
  }

  return { ok: true, value: { email: emailCheck.email, code } };
}
