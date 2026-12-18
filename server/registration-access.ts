import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Acceso a la ruta de registro: /registro/<REGISTRATION_SECRET>.
 *
 * Es un enlace secreto que se comparte a mano con cada profesional. No es una
 * medida de seguridad fuerte (quien tenga el enlace puede registrarse, y se
 * puede reenviar), pero se valida en el servidor, no solo se "esconde" en la
 * interfaz. Se reemplaza por invitaciones individuales con token más adelante.
 *
 * Si la variable no está definida o es muy corta, el registro queda cerrado.
 */
const MIN_SECRET_LENGTH = 12;

export function isValidRegistrationToken(candidate: string): boolean {
  const secret = process.env.REGISTRATION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return false;

  // Se comparan los hashes para que la comparación tarde lo mismo siempre.
  const a = createHash('sha256').update(candidate).digest();
  const b = createHash('sha256').update(secret).digest();
  return timingSafeEqual(a, b);
}

/**
 * ¿Se permite registrarse? Dos vías:
 *  - REGISTRATION_OPEN=true: el registro está abierto (botón dentro del modal
 *    "Acceso profesional" de la landing). Apagarlo es cambiar la variable.
 *  - Si no, hace falta el enlace secreto /registro/<REGISTRATION_SECRET>.
 */
export function isRegistrationAllowed(candidate: string): boolean {
  if (process.env.REGISTRATION_OPEN === 'true') return true;
  return isValidRegistrationToken(candidate);
}
