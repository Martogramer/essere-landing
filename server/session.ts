import 'server-only';
import { cookies } from 'next/headers';
import { createSessionToken, readSessionToken } from './session-token';

/**
 * Sesión por cookie propia. La cookie es httpOnly (el JavaScript del navegador
 * no la puede leer), SameSite=Lax y Secure en producción. Dura 30 días desde
 * el último ingreso, para que los profesionales no tengan que loguearse cada vez.
 */
const COOKIE_NAME = 'essere_session';
const TTL_SECONDS = 60 * 60 * 24 * 30;

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('Falta SESSION_SECRET (mínimo 32 caracteres, ver .env.example)');
  }
  return secret;
}

export async function startSession(professionalId: string): Promise<void> {
  const token = createSessionToken(professionalId, {
    secret: sessionSecret(),
    ttlMs: TTL_SECONDS * 1000
  });
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: TTL_SECONDS
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** Id del profesional de la sesión, o null si no hay sesión válida. */
export async function getSessionProfessionalId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return readSessionToken(token, { secret: sessionSecret() })?.professionalId ?? null;
}
