import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RegistrationError } from '../domain/registration';
import { createRegistrationService } from './registration-service';
import type { IdentityProvider, Logger, ProfessionalRepository } from './ports';

/**
 * Prueba el caso de uso con implementaciones falsas en memoria:
 * no necesita AWS ni PostgreSQL.
 * Ejecutar: npx tsx --test server/application/registration-service.test.ts
 */

type Row = { fullName: string; status: 'PENDING_CONFIRMATION' | 'ACTIVE'; subject?: string };

function setup() {
  const rows = new Map<string, Row>();
  const users = new Map<string, { confirmed: boolean; code: string }>();
  const counters = { signUps: 0, resends: 0 };
  const flags = { dbDown: false, failMarkConfirmedOnce: false, failAttachSubject: false };
  const logs: string[] = [];

  const identity: IdentityProvider = {
    async signUp({ email }) {
      counters.signUps++;
      if (users.has(email)) throw new RegistrationError('EMAIL_IN_USE');
      users.set(email, { confirmed: false, code: '123456' });
      return { subject: `sub-${email}` };
    },
    async confirmSignUp(email, code) {
      const user = users.get(email);
      if (!user) throw new RegistrationError('USER_NOT_FOUND');
      if (user.confirmed) throw new RegistrationError('ALREADY_CONFIRMED');
      if (user.code !== code) throw new RegistrationError('INVALID_CODE');
      user.confirmed = true;
    },
    async resendConfirmationCode(email) {
      const user = users.get(email);
      if (!user) throw new RegistrationError('USER_NOT_FOUND');
      if (user.confirmed) throw new RegistrationError('ALREADY_CONFIRMED');
      counters.resends++;
    }
  };

  const professionals: ProfessionalRepository = {
    async upsertPending({ email, fullName }) {
      if (flags.dbDown) throw new Error('connect ETIMEDOUT');
      const current = rows.get(email);
      if (!current) rows.set(email, { fullName, status: 'PENDING_CONFIRMATION' });
      else if (current.status === 'PENDING_CONFIRMATION') current.fullName = fullName;
    },
    async attachSubject(email, subject) {
      if (flags.failAttachSubject) throw new Error('db error');
      const row = rows.get(email);
      if (row) row.subject = subject;
    },
    async markConfirmed(email) {
      if (flags.failMarkConfirmedOnce) {
        flags.failMarkConfirmedOnce = false;
        throw new Error('db error');
      }
      const row = rows.get(email);
      if (!row) return false;
      row.status = 'ACTIVE';
      return true;
    }
  };

  const logger: Logger = {
    error: (message) => logs.push(`error: ${message}`),
    warn: (message) => logs.push(`warn: ${message}`)
  };

  const service = createRegistrationService({ identity, professionals, logger });
  return { service, rows, users, counters, flags, logs };
}

const valid = {
  email: '  Ana.Perez@Correo.com ',
  fullName: '  Ana   Pérez ',
  password: 'Clave-segura-1'
};

test('registro + confirmación: deja el profesional ACTIVE con su sub', async () => {
  const { service, rows } = setup();

  const registered = await service.register(valid);
  assert.deepEqual(registered, { ok: true, email: 'ana.perez@correo.com' });
  assert.equal(rows.get('ana.perez@correo.com')?.status, 'PENDING_CONFIRMATION');
  assert.equal(rows.get('ana.perez@correo.com')?.fullName, 'Ana Pérez');
  assert.equal(rows.get('ana.perez@correo.com')?.subject, 'sub-ana.perez@correo.com');

  const confirmed = await service.confirm({ email: 'ana.perez@correo.com', code: '123 456' });
  assert.deepEqual(confirmed, { ok: true });
  assert.equal(rows.get('ana.perez@correo.com')?.status, 'ACTIVE');
});

test('datos inválidos: devuelve errores por campo y no toca nada', async () => {
  const { service, rows, counters } = setup();

  const result = await service.register({ email: 'no-es-mail', fullName: 'A', password: '123' });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.fieldErrors?.email);
    assert.ok(result.fieldErrors?.fullName);
    assert.ok(result.fieldErrors?.password);
  }
  assert.equal(rows.size, 0);
  assert.equal(counters.signUps, 0);
});

test('si la base no responde, no se crea nada en Cognito', async () => {
  const { service, flags, counters, logs } = setup();
  flags.dbDown = true;

  const result = await service.register(valid);
  assert.deepEqual(result, { ok: false, error: 'UNKNOWN' });
  assert.equal(counters.signUps, 0);
  assert.equal(logs.length, 1);
});

test('registrar de nuevo un correo pendiente reenvía el código', async () => {
  const { service, counters, users } = setup();
  await service.register(valid);

  const again = await service.register(valid);
  assert.deepEqual(again, { ok: true, email: 'ana.perez@correo.com' });
  assert.equal(counters.resends, 1);
  assert.equal(users.size, 1);
});

test('registrar un correo ya confirmado devuelve EMAIL_IN_USE', async () => {
  const { service } = setup();
  await service.register(valid);
  await service.confirm({ email: 'ana.perez@correo.com', code: '123456' });

  const again = await service.register(valid);
  assert.deepEqual(again, { ok: false, error: 'EMAIL_IN_USE' });
});

test('código incorrecto: INVALID_CODE y el perfil sigue pendiente', async () => {
  const { service, rows } = setup();
  await service.register(valid);

  const result = await service.confirm({ email: 'ana.perez@correo.com', code: '000000' });
  assert.deepEqual(result, { ok: false, error: 'INVALID_CODE' });
  assert.equal(rows.get('ana.perez@correo.com')?.status, 'PENDING_CONFIRMATION');
});

test('código con formato inválido no llega a Cognito', async () => {
  const { service } = setup();
  const result = await service.confirm({ email: 'ana.perez@correo.com', code: 'abc' });
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.fieldErrors?.code);
});

test('si la base falla después de confirmar en Cognito, el reintento lo termina', async () => {
  const { service, rows, flags } = setup();
  await service.register(valid);
  flags.failMarkConfirmedOnce = true;

  const first = await service.confirm({ email: 'ana.perez@correo.com', code: '123456' });
  assert.deepEqual(first, { ok: false, error: 'UNKNOWN' });
  assert.equal(rows.get('ana.perez@correo.com')?.status, 'PENDING_CONFIRMATION');

  // Cognito ya lo tiene confirmado (ALREADY_CONFIRMED), igual se completa la base.
  const retry = await service.confirm({ email: 'ana.perez@correo.com', code: '123456' });
  assert.deepEqual(retry, { ok: true });
  assert.equal(rows.get('ana.perez@correo.com')?.status, 'ACTIVE');
});

test('si no se puede guardar el sub, el registro sigue adelante', async () => {
  const { service, flags, logs } = setup();
  flags.failAttachSubject = true;

  const result = await service.register(valid);
  assert.deepEqual(result, { ok: true, email: 'ana.perez@correo.com' });
  assert.ok(logs.some((l) => l.includes('sub de Cognito')));
});

test('reenviar código: ok para pendiente, error para inexistente', async () => {
  const { service } = setup();
  await service.register(valid);

  assert.deepEqual(await service.resend('ana.perez@correo.com'), { ok: true });
  assert.deepEqual(await service.resend('otra@correo.com'), { ok: false, error: 'USER_NOT_FOUND' });
});
