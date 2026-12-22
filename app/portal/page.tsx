import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { getCurrentProfessional } from '@/server/current-professional';
import { logoutAction } from './actions';

export const metadata: Metadata = {
  title: 'Portal de profesionales — ESSERE',
  robots: { index: false, follow: false }
};

// Depende de la cookie de cada visitante: nunca se genera de antemano.
export const dynamic = 'force-dynamic';

const ROLE_LABEL = { ADMIN: 'Administración', PROFESSIONAL: 'Profesional' } as const;

export default async function PortalPage() {
  const professional = await getCurrentProfessional();
  if (!professional) redirect('/');

  return (
    <main className="relative min-h-screen overflow-hidden px-5 py-14 sm:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-essere-blue/25 blur-[90px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-essere-violet/20 blur-[90px]"
      />

      <div className="relative mx-auto w-full max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <Logo />
          <form action={logoutAction}>
            <Button type="submit" variant="outline" className="h-10 rounded-full px-5">
              Salir
            </Button>
          </form>
        </div>

        <div className="rounded-3xl border border-border bg-card p-7 shadow-xl sm:p-10">
          <p className="mb-4 text-xs font-bold tracking-[0.25em] text-essere-violet">
            PORTAL DE PROFESIONALES
          </p>
          <h1 className="font-serif text-4xl font-medium text-foreground sm:text-5xl">
            Hola, {professional.fullName}.
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            {ROLE_LABEL[professional.role]} · {professional.email}
          </p>
          <p className="mt-8 rounded-2xl bg-muted px-5 py-4 text-base text-foreground/80">
            Tu sesión queda iniciada en este dispositivo. Muy pronto vas a encontrar
            acá tu calendario y la reserva de consultorios.
          </p>
        </div>
      </div>
    </main>
  );
}
