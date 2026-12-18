'use client';

import { useActionState, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { confirmAction, registerAction, resendAction, type FormState } from './actions';

const initialState: FormState = { step: 'register' };

const primaryButton =
  'mt-2 h-12 w-full rounded-full bg-essere-navy text-base text-essere-navy-foreground hover:bg-essere-navy/90';
const fieldClass = 'h-12 rounded-xl bg-background text-base';

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

function Banner({ tone, children }: { tone: 'error' | 'notice'; children: React.ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive'
          : 'rounded-xl border border-essere-blue/30 bg-essere-blue/10 px-4 py-3 text-sm text-foreground'
      }
    >
      {children}
    </p>
  );
}

export function RegistrationFlow({ token = '' }: { token?: string }) {
  const [registerState, registerForm, registering] = useActionState(registerAction, initialState);
  const [confirmState, confirmForm, confirming] = useActionState(confirmAction, initialState);
  const [resendState, resendForm, resending] = useActionState(resendAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  // 3) Listo
  if (confirmState.step === 'done') {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-essere-blue/15 text-essere-blue">
          <Check className="size-7" />
        </span>
        <h1 className="mt-6 font-serif text-4xl font-medium text-foreground">¡Listo!</h1>
        <p className="mt-3 text-base text-muted-foreground">
          Tu correo quedó confirmado. Cuando el portal esté disponible vas a poder
          ingresar con este correo y tu contraseña.
        </p>
      </div>
    );
  }

  // 2) Confirmar con el código del mail
  if (registerState.step === 'confirm' && registerState.email) {
    const email = registerState.email;
    const message = resendState.error ?? confirmState.error;

    return (
      <div>
        <h1 className="font-serif text-4xl font-medium text-foreground">Revisá tu correo.</h1>
        <p className="mt-3 text-base text-muted-foreground">
          Enviamos un código de 6 números a <strong className="text-foreground">{email}</strong>.
          Puede tardar un minuto en llegar; mirá también en spam.
        </p>

        <form action={confirmForm} className="mt-6 flex flex-col gap-4" noValidate>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="email" value={email} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="code" className="text-foreground">
              Código de confirmación
            </Label>
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              placeholder="123456"
              className={`${fieldClass} tracking-[0.3em]`}
              aria-invalid={Boolean(confirmState.fieldErrors?.code)}
              aria-describedby="code-error"
              required
            />
            <FieldError id="code-error" message={confirmState.fieldErrors?.code} />
          </div>

          {message && <Banner tone="error">{message}</Banner>}
          {!message && resendState.notice && <Banner tone="notice">{resendState.notice}</Banner>}

          <Button type="submit" disabled={confirming} className={primaryButton}>
            {confirming ? 'Confirmando…' : 'Confirmar'}
          </Button>
        </form>

        <form action={resendForm} className="mt-4 text-center">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="email" value={email} />
          <button
            type="submit"
            disabled={resending}
            className="text-sm font-medium text-essere-blue hover:underline disabled:opacity-50"
          >
            {resending ? 'Enviando…' : '¿No te llegó? Reenviar código'}
          </button>
        </form>
      </div>
    );
  }

  // 1) Crear la cuenta
  return (
    <div>
      <h1 className="font-serif text-4xl font-medium text-foreground">Creá tu cuenta.</h1>
      <p className="mt-3 text-base text-muted-foreground">
        Registrate con tu correo. Te vamos a enviar un código para confirmarlo.
      </p>

      <form action={registerForm} className="mt-6 flex flex-col gap-4" noValidate>
        <input type="hidden" name="token" value={token} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fullName" className="text-foreground">
            Nombre y apellido
          </Label>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            defaultValue={registerState.values?.fullName}
            className={fieldClass}
            aria-invalid={Boolean(registerState.fieldErrors?.fullName)}
            aria-describedby="fullName-error"
            required
          />
          <FieldError id="fullName-error" message={registerState.fieldErrors?.fullName} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email" className="text-foreground">
            Correo electrónico
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            defaultValue={registerState.values?.email}
            className={fieldClass}
            aria-invalid={Boolean(registerState.fieldErrors?.email)}
            aria-describedby="email-error"
            required
          />
          <FieldError id="email-error" message={registerState.fieldErrors?.email} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password" className="text-foreground">
            Contraseña
          </Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`${fieldClass} pr-16`}
              aria-invalid={Boolean(registerState.fieldErrors?.password)}
              aria-describedby="password-hint password-error"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute top-1/2 right-4 -translate-y-1/2 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              {showPassword ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          <p id="password-hint" className="text-sm text-muted-foreground">
            Mínimo 8 caracteres, con mayúscula, minúscula, número y un símbolo.
          </p>
          <FieldError id="password-error" message={registerState.fieldErrors?.password} />
        </div>

        {registerState.error && <Banner tone="error">{registerState.error}</Banner>}

        <Button type="submit" disabled={registering} className={primaryButton}>
          {registering ? 'Creando cuenta…' : 'Crear cuenta'}
        </Button>
      </form>
    </div>
  );
}
