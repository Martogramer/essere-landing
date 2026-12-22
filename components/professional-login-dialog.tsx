'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { RegistrationFlow } from '@/app/registro/[token]/registration-flow';
import {
  loginAction,
  logoutAction,
  sessionAction,
  type LoginState
} from '@/app/portal/actions';

const initialLoginState: LoginState = {};

/**
 * Modal de acceso para profesionales: ingresar o crear cuenta.
 * Si el navegador ya tiene una sesión iniciada, en lugar del formulario
 * muestra un acceso directo al portal.
 */
export function ProfessionalLoginDialog({
  children
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  // undefined = todavía consultando; null = sin sesión.
  const [session, setSession] = useState<{ fullName: string } | null | undefined>(undefined);
  const [loginState, loginForm, loggingIn] = useActionState(loginAction, initialLoginState);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    sessionAction()
      .then((result) => !cancelled && setSession(result))
      .catch(() => !cancelled && setSession(null));
    return () => {
      cancelled = true;
    };
  }, [open]);

  const hasSession = Boolean(session);
  const registering = mode === 'register' && !hasSession;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto border-border bg-card p-8 sm:rounded-2xl">
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <Logo className="mb-2" />
          <p className="text-xs font-bold tracking-[0.22em] text-essere-violet">
            PORTAL DE PROFESIONALES
          </p>
          <DialogTitle
            className={
              registering ? 'sr-only' : 'font-serif text-3xl font-medium text-foreground'
            }
          >
            {registering
              ? 'Crear cuenta de profesional'
              : hasSession
                ? `Hola, ${session?.fullName}.`
                : 'Qué bueno verte.'}
          </DialogTitle>
          <DialogDescription className={registering ? 'sr-only' : 'text-base'}>
            {registering
              ? 'Registrate con tu correo y confirmalo con un código.'
              : hasSession
                ? 'Tu sesión está iniciada en este dispositivo.'
                : 'Ingresá para acceder a tu espacio de trabajo.'}
          </DialogDescription>
        </DialogHeader>

        {session === undefined ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Un momento…</p>
        ) : session ? (
          <div className="flex flex-col gap-3">
            <Button
              asChild
              className="h-11 w-full rounded-full bg-essere-navy text-essere-navy-foreground hover:bg-essere-navy/90"
            >
              <Link href="/portal">Ir a mi portal</Link>
            </Button>
            <form action={logoutAction}>
              <button
                type="submit"
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground hover:underline"
              >
                Salir
              </button>
            </form>
          </div>
        ) : (
          <>
            <div
              role="tablist"
              className="grid grid-cols-2 rounded-full bg-muted p-1 text-sm font-medium"
            >
              {(
                [
                  ['login', 'Ingresar'],
                  ['register', 'Crear cuenta']
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  onClick={() => setMode(value)}
                  className={`rounded-full px-4 py-2 transition-colors ${
                    mode === value
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'register' ? (
              <RegistrationFlow />
            ) : (
              <form action={loginForm} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5 text-left">
                  <Label htmlFor="login-email" className="text-foreground">
                    Correo electrónico
                  </Label>
                  <Input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="tu@correo.com"
                    defaultValue={loginState.values?.email}
                    aria-invalid={Boolean(loginState.fieldErrors?.email)}
                    required
                  />
                  {loginState.fieldErrors?.email && (
                    <p className="text-sm text-destructive">{loginState.fieldErrors.email}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 text-left">
                  <Label htmlFor="login-password" className="text-foreground">
                    Contraseña
                  </Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="pr-16"
                      aria-invalid={Boolean(loginState.fieldErrors?.password)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>
                  {loginState.fieldErrors?.password && (
                    <p className="text-sm text-destructive">{loginState.fieldErrors.password}</p>
                  )}
                </div>

                {loginState.error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  >
                    {loginState.error}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={loggingIn}
                  className="mt-2 h-11 w-full rounded-full bg-essere-navy text-essere-navy-foreground hover:bg-essere-navy/90"
                >
                  {loggingIn ? 'Ingresando…' : 'Ingresar'}
                </Button>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
