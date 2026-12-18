'use client';

import { useState } from 'react';
import { Logo } from '@/components/logo';
import { RegistrationFlow } from '@/app/registro/[token]/registration-flow';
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

/**
 * Modal de acceso para profesionales.
 *
 * Esta es una maqueta de interfaz: no hay autenticación real conectada
 * todavía. El submit no llama a ningún backend a propósito — eso se
 * resuelve cuando definamos la estrategia de autenticación del portal
 * (ver roadmap: núcleo de identidad y acceso).
 */
export function ProfessionalLoginDialog({
  children
}: {
  children: React.ReactNode;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto border-border bg-card p-8 sm:rounded-2xl">
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <Logo className="mb-2" />
          <p className="text-xs font-bold tracking-[0.22em] text-essere-violet">
            PORTAL DE PROFESIONALES
          </p>
          <DialogTitle
            className={
              mode === 'login'
                ? 'font-serif text-3xl font-medium text-foreground'
                : 'sr-only'
            }
          >
            {mode === 'login' ? 'Qué bueno verte.' : 'Crear cuenta de profesional'}
          </DialogTitle>
          <DialogDescription
            className={mode === 'login' ? 'text-base' : 'sr-only'}
          >
            {mode === 'login'
              ? 'Ingresá para acceder a tu espacio de trabajo.'
              : 'Registrate con tu correo y confirmalo con un código.'}
          </DialogDescription>
        </DialogHeader>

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

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="flex flex-col gap-1.5 text-left">
            <Label htmlFor="email" className="text-foreground">
              Correo electrónico
            </Label>
            <Input id="email" type="email" placeholder="tu@correo.com" />
          </div>

          <div className="flex flex-col gap-1.5 text-left">
            <Label htmlFor="password" className="text-foreground">
              Contraseña
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {showPassword ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="mt-2 h-11 w-full rounded-full bg-essere-navy text-essere-navy-foreground hover:bg-essere-navy/90"
          >
            Ingresar
          </Button>

          <button
            type="button"
            className="text-center text-sm text-essere-blue hover:underline"
          >
            Usar acceso de demostración
          </button>
        </form>
        )}

        {mode === 'login' && (
          <p className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
            Prototipo privado · La autenticación productiva se conectará en la
            siguiente fase.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
