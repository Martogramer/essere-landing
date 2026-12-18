import 'server-only';
import { readFileSync } from 'node:fs';
import { Pool, type PoolConfig } from 'pg';
import { getDatabaseConfig } from '../config';

// En desarrollo, Next recarga los módulos con cada cambio. Guardamos el pool
// en globalThis para no abrir conexiones nuevas en cada recarga.
const globalForDb = globalThis as unknown as { __esserePool?: Pool };

function sslOptions(config: ReturnType<typeof getDatabaseConfig>): PoolConfig['ssl'] {
  switch (config.sslMode) {
    case 'disable':
      return false;
    case 'verify':
      if (!config.sslCaPath) {
        throw new Error('DB_SSL=verify requiere DB_SSL_CA (ruta al bundle de certificados de RDS)');
      }
      return { ca: readFileSync(config.sslCaPath, 'utf8'), rejectUnauthorized: true };
    default:
      // "require": cifra la conexión pero no verifica el certificado del servidor.
      return { rejectUnauthorized: false };
  }
}

export function getPool(): Pool {
  if (!globalForDb.__esserePool) {
    const config = getDatabaseConfig();
    globalForDb.__esserePool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      ssl: sslOptions(config),
      max: 5,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000
    });
  }
  return globalForDb.__esserePool;
}
