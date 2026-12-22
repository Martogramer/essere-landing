import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RegistrationError } from '../domain/registration';
import { toRegistrationError } from './cognito-errors';

function awsError(name: string, message = '') {
  const err = new Error(message);
  err.name = name;
  return err;
}

test('traduce las excepciones de Cognito a códigos de dominio', () => {
  const cases: Array<[Error, string]> = [
    [awsError('UsernameExistsException'), 'EMAIL_IN_USE'],
    [awsError('InvalidPasswordException'), 'INVALID_PASSWORD'],
    [awsError('CodeMismatchException'), 'INVALID_CODE'],
    [awsError('ExpiredCodeException'), 'CODE_EXPIRED'],
    [awsError('LimitExceededException'), 'TOO_MANY_ATTEMPTS'],
    [awsError('TooManyRequestsException'), 'TOO_MANY_ATTEMPTS'],
    [awsError('UserNotFoundException'), 'USER_NOT_FOUND'],
    [awsError('InternalErrorException'), 'UNKNOWN']
  ];
  for (const [err, code] of cases) {
    assert.equal(toRegistrationError(err).code, code, err.name);
  }
});

test('detecta "ya confirmado" en los dos mensajes que usa Cognito', () => {
  assert.equal(
    toRegistrationError(
      awsError('NotAuthorizedException', 'User cannot be confirmed. Current status is CONFIRMED')
    ).code,
    'ALREADY_CONFIRMED'
  );
  assert.equal(
    toRegistrationError(awsError('InvalidParameterException', 'User is already confirmed.')).code,
    'ALREADY_CONFIRMED'
  );
});

test('InvalidParameterException: contraseña vs. otros parámetros', () => {
  assert.equal(
    toRegistrationError(awsError('InvalidParameterException', 'Password did not conform')).code,
    'INVALID_PASSWORD'
  );
  assert.equal(
    toRegistrationError(awsError('InvalidParameterException', 'Invalid email address format.')).code,
    'INVALID_INPUT'
  );
});

test('no rompe con valores que no son errores', () => {
  assert.equal(toRegistrationError(undefined).code, 'UNKNOWN');
  assert.equal(toRegistrationError('boom').code, 'UNKNOWN');
  const own = new RegistrationError('INVALID_CODE');
  assert.equal(toRegistrationError(own), own);
});

test('traduce las excepciones de Cognito al iniciar sesión', async () => {
  const { toLoginError } = await import('./cognito-errors');
  const cases: Array<[Error, string]> = [
    [awsError('UserNotFoundException'), 'INVALID_CREDENTIALS'],
    [awsError('NotAuthorizedException', 'Incorrect username or password.'), 'INVALID_CREDENTIALS'],
    [awsError('NotAuthorizedException', 'Password attempts exceeded'), 'TOO_MANY_ATTEMPTS'],
    [awsError('NotAuthorizedException', 'User is disabled.'), 'NOT_ACTIVE'],
    [awsError('UserNotConfirmedException'), 'NOT_CONFIRMED'],
    [awsError('TooManyRequestsException'), 'TOO_MANY_ATTEMPTS'],
    [awsError('InvalidParameterException', 'USER_PASSWORD_AUTH flow not enabled for this client'), 'UNKNOWN']
  ];
  for (const [err, code] of cases) {
    assert.equal(toLoginError(err).code, code, `${err.name}: ${err.message}`);
  }
});
