'use server';

import { redirect } from 'next/navigation';
import type { FieldErrors } from '@/server/domain/registration';
import { getLoginService } from '@/server/container';
import { getCurrentProfessional } from '@/server/current-professional';
import { endSession, startSession } from '@/server/session';
import { loginErrorMessage } from './messages';

export type LoginState = {
  values?: { email: string };
  fieldErrors?: FieldErrors;
  error?: string;
};

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = text(formData, 'email');

  try {
    const result = await getLoginService().login({ email, password: text(formData, 'password') });
    if (!result.ok) {
      return {
        values: { email },
        fieldErrors: result.fieldErrors,
        error: result.error ? loginErrorMessage(result.error) : undefined
      };
    }
    await startSession(result.professional.id);
  } catch (err) {
    // Típicamente: falta una variable de entorno (por ejemplo SESSION_SECRET).
    console.error('login: no se pudo iniciar sesión', err);
    return { values: { email }, error: loginErrorMessage('UNKNOWN') };
  }

  // redirect() funciona lanzando una excepción: tiene que quedar fuera del try/catch.
  redirect('/portal');
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect('/');
}

/** Para el modal de la landing: ¿ya hay una sesión iniciada en este navegador? */
export async function sessionAction(): Promise<{ fullName: string } | null> {
  try {
    const professional = await getCurrentProfessional();
    return professional ? { fullName: professional.fullName } : null;
  } catch (err) {
    console.error('sesión: no se pudo leer', err);
    return null;
  }
}
