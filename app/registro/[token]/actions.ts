'use server';

import type { FieldErrors } from '@/server/domain/registration';
import { getRegistrationService } from '@/server/container';
import { isRegistrationAllowed } from '@/server/registration-access';
import { errorMessage } from './messages';

/**
 * Server Actions del registro. Corren siempre en el servidor y VUELVEN a
 * verificar el enlace secreto: que la página no sea visible no alcanza,
 * porque cualquiera podría invocar la acción directamente.
 */

export type FormState = {
  step: 'register' | 'confirm' | 'done';
  email?: string;
  values?: { email: string; fullName: string };
  fieldErrors?: FieldErrors;
  error?: string;
  notice?: string;
};

const INVALID_LINK = 'Este enlace no es válido.';

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

export async function registerAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const values = { email: text(formData, 'email'), fullName: text(formData, 'fullName') };

  if (!isRegistrationAllowed(text(formData, 'token'))) {
    return { step: 'register', values, error: INVALID_LINK };
  }

  try {
    const result = await getRegistrationService().register({
      ...values,
      password: text(formData, 'password')
    });
    if (result.ok) return { step: 'confirm', email: result.email };
    return {
      step: 'register',
      values,
      fieldErrors: result.fieldErrors,
      error: result.error ? errorMessage(result.error) : undefined
    };
  } catch (err) {
    // Típicamente: falta una variable de entorno.
    console.error('registro: no se pudo iniciar el servicio', err);
    return { step: 'register', values, error: errorMessage('UNKNOWN') };
  }
}

export async function confirmAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = text(formData, 'email');

  if (!isRegistrationAllowed(text(formData, 'token'))) {
    return { step: 'confirm', email, error: INVALID_LINK };
  }

  try {
    const result = await getRegistrationService().confirm({
      email,
      code: text(formData, 'code')
    });
    if (result.ok) return { step: 'done', email };
    return {
      step: 'confirm',
      email,
      fieldErrors: result.fieldErrors,
      error: result.error ? errorMessage(result.error) : undefined
    };
  } catch (err) {
    console.error('confirmación: no se pudo iniciar el servicio', err);
    return { step: 'confirm', email, error: errorMessage('UNKNOWN') };
  }
}

export async function resendAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = text(formData, 'email');

  if (!isRegistrationAllowed(text(formData, 'token'))) {
    return { step: 'confirm', email, error: INVALID_LINK };
  }

  try {
    const result = await getRegistrationService().resend(email);
    if (result.ok) return { step: 'confirm', email, notice: 'Te enviamos un código nuevo.' };
    return {
      step: 'confirm',
      email,
      error: result.error ? errorMessage(result.error) : errorMessage('INVALID_INPUT')
    };
  } catch (err) {
    console.error('reenvío: no se pudo iniciar el servicio', err);
    return { step: 'confirm', email, error: errorMessage('UNKNOWN') };
  }
}
