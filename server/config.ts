import 'server-only';

/**
 * Configuración leída de variables de entorno, de forma perezosa: recién
 * se valida cuando se necesita, así `next build` no falla si faltan.
 *
 * Los nombres no empiezan con "AWS_" a propósito: Amplify Hosting no permite
 * variables de entorno con ese prefijo.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name} (ver .env.example)`);
  }
  return value;
}

export function getCognitoConfig() {
  return {
    region: required('COGNITO_REGION'),
    clientId: required('COGNITO_CLIENT_ID'),
    // Solo si el app client de Cognito se creó con client secret.
    clientSecret: process.env.COGNITO_CLIENT_SECRET || undefined
  };
}

export type DatabaseSslMode = 'require' | 'verify' | 'disable';

export function getDatabaseConfig() {
  const sslMode = (process.env.DB_SSL ?? 'require') as DatabaseSslMode;
  if (!['require', 'verify', 'disable'].includes(sslMode)) {
    throw new Error('DB_SSL debe ser "require", "verify" o "disable"');
  }

  return {
    host: required('DB_HOST'),
    port: Number(process.env.DB_PORT ?? 5432),
    database: required('DB_NAME'),
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
    sslMode,
    sslCaPath: process.env.DB_SSL_CA || undefined
  };
}
