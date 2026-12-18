import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Logo } from '@/components/logo';
import { isValidRegistrationToken } from '@/server/registration-access';
import { RegistrationFlow } from './registration-flow';

// Ruta oculta: no está enlazada desde ningún lado, no se indexa y no filtra
// el enlace por el encabezado Referer.
export const metadata: Metadata = {
  title: 'Registro de profesionales — ESSERE',
  robots: { index: false, follow: false },
  referrer: 'no-referrer'
};

export default async function RegistroPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // Cualquier enlace que no coincida (o si el registro está cerrado) da 404.
  if (!isValidRegistrationToken(token)) notFound();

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

      <div className="relative mx-auto w-full max-w-md">
        <Logo className="mb-8" />
        <div className="rounded-3xl border border-border bg-card p-7 shadow-xl sm:p-9">
          <p className="mb-4 text-xs font-bold tracking-[0.25em] text-essere-violet">
            REGISTRO DE PROFESIONALES
          </p>
          <RegistrationFlow token={token} />
        </div>
      </div>
    </main>
  );
}
