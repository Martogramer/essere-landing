import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Token de sesión propio de ESSERE: "v1.<payload>.<firma>".
 *  - payload = { sid: id del profesional, exp: vencimiento en ms }, en base64url.
 *  - firma   = HMAC-SHA256 del payload con SESSION_SECRET.
 * No contiene rol ni estado: esos se leen de la base en cada pedido, así que
 * deshabilitar a un profesional corta su acceso aunque su cookie siga vigente.
 * Funciones puras (sin cookies ni env) para poder probarlas.
 */
const VERSION = 'v1';

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(`${VERSION}.${payload}`).digest('base64url');
}

export function createSessionToken(
  professionalId: string,
  options: { secret: string; ttlMs: number; now?: number }
): string {
  const exp = (options.now ?? Date.now()) + options.ttlMs;
  const payload = Buffer.from(JSON.stringify({ sid: professionalId, exp })).toString('base64url');
  return `${VERSION}.${payload}.${sign(payload, options.secret)}`;
}

export function readSessionToken(
  token: string,
  options: { secret: string; now?: number }
): { professionalId: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const [, payload, signature] = parts;

  const expected = Buffer.from(sign(payload, options.secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sid?: unknown;
      exp?: unknown;
    };
    if (typeof data.sid !== 'string' || typeof data.exp !== 'number') return null;
    if (data.exp <= (options.now ?? Date.now())) return null;
    return { professionalId: data.sid };
  } catch {
    return null;
  }
}
