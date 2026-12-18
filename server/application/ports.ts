/**
 * Puertos: lo que el caso de uso necesita del mundo exterior.
 * Las implementaciones reales viven en server/infrastructure/.
 * Cambiar de Cognito a otro proveedor, o de RDS a otra base, no toca
 * el caso de uso: solo se escribe otro adaptador.
 */

export interface IdentityProvider {
  /** Crea el usuario sin confirmar y dispara el mail con el código. */
  signUp(input: {
    email: string;
    fullName: string;
    password: string;
  }): Promise<{ subject: string }>;

  confirmSignUp(email: string, code: string): Promise<void>;

  resendConfirmationCode(email: string): Promise<void>;
}

export interface ProfessionalRepository {
  /** Crea (o actualiza el nombre de) un profesional pendiente de confirmar. */
  upsertPending(input: { email: string; fullName: string }): Promise<void>;

  /** Guarda el identificador del proveedor de identidad (sub de Cognito). */
  attachSubject(email: string, subject: string): Promise<void>;

  /** Pasa a ACTIVE. Idempotente. Devuelve false si no existía el profesional. */
  markConfirmed(email: string): Promise<boolean>;
}

export interface Logger {
  error(message: string, detail?: unknown): void;
  warn(message: string, detail?: unknown): void;
}
