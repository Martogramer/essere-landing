import 'server-only';
import type { Professional } from './domain/professional';
import { getProfessionals } from './container';
import { getSessionProfessionalId } from './session';

/**
 * Profesional de la sesión actual, o null. Siempre se vuelve a leer de la base
 * y se exige status ACTIVE: así deshabilitar a alguien surte efecto enseguida.
 */
export async function getCurrentProfessional(): Promise<Professional | null> {
  const id = await getSessionProfessionalId();
  if (!id) return null;
  const professional = await getProfessionals().findById(id);
  return professional?.status === 'ACTIVE' ? professional : null;
}
