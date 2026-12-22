import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LoginError } from '../domain/auth';
import type { Professional } from '../domain/professional';
import { createLoginService } from './login-service';

function setup(options: {
  signIn?: () => Promise<{ subject?: string }>;
  professional?: Professional | null;
}) {
  let stored: Professional | null =
    options.professional === undefined
      ? { id: 'p1', email: 'ana@correo.com', fullName: 'Ana', role: 'PROFESSIONAL', status: 'ACTIVE' }
      : options.professional;
  const calls: string[] = [];
  const logs: string[] = [];

  const service = createLoginService({
    authenticator: {
      signIn: options.signIn ?? (async () => ({ subject: 'sub-1' }))
    },
    professionals: {
      async findByEmail() {
        return stored;
      },
      async findById() {
        return stored;
      },
      async upsertPending() {},
      async attachSubject() {
        calls.push('attachSubject');
      },
      async markConfirmed() {
        calls.push('markConfirmed');
        if (stored) stored = { ...stored, status: 'ACTIVE' };
        return true;
      }
    },
    logger: { error: (m) => logs.push(m), warn: (m) => logs.push(m) }
  });
  return { service, calls, logs };
}

test('ingresa con credenciales correctas y profesional activo', async () => {
  const { service, calls } = setup({});
  const result = await service.login({ email: ' Ana@Correo.com ', password: 'x' });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.professional.id, 'p1');
  assert.deepEqual(calls, ['attachSubject']);
});

test('rechaza datos inválidos sin llamar al proveedor', async () => {
  let called = false;
  const { service } = setup({
    signIn: async () => {
      called = true;
      return {};
    }
  });
  const result = await service.login({ email: 'no-es-mail', password: '' });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.fieldErrors?.email);
    assert.ok(result.fieldErrors?.password);
  }
  assert.equal(called, false);
});

test('traduce el error del proveedor y no consulta la base', async () => {
  const { service } = setup({
    signIn: async () => {
      throw new LoginError('INVALID_CREDENTIALS');
    }
  });
  const result = await service.login({ email: 'ana@correo.com', password: 'mala' });
  assert.deepEqual(result, { ok: false, error: 'INVALID_CREDENTIALS' });
});

test('un error desconocido del proveedor se registra en el log', async () => {
  const { service, logs } = setup({
    signIn: async () => {
      throw new LoginError('UNKNOWN', { cause: new Error('flow not enabled') });
    }
  });
  const result = await service.login({ email: 'ana@correo.com', password: 'x' });
  assert.deepEqual(result, { ok: false, error: 'UNKNOWN' });
  assert.equal(logs.length, 1);
});

test('corrige un perfil PENDING_CONFIRMATION cuando Cognito acepta la contraseña', async () => {
  const { service, calls } = setup({
    professional: { id: 'p1', email: 'ana@correo.com', fullName: 'Ana', role: 'PROFESSIONAL', status: 'PENDING_CONFIRMATION' }
  });
  const result = await service.login({ email: 'ana@correo.com', password: 'x' });
  assert.equal(result.ok, true);
  assert.ok(calls.includes('markConfirmed'));
});

test('no da acceso si existe en Cognito pero no en la base', async () => {
  const { service } = setup({ professional: null });
  const result = await service.login({ email: 'ana@correo.com', password: 'x' });
  assert.deepEqual(result, { ok: false, error: 'NOT_ACTIVE' });
});
