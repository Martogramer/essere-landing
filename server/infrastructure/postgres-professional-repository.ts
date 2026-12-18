import 'server-only';
import type { Pool } from 'pg';
import type { ProfessionalRepository } from '../application/ports';

/**
 * Repositorio de profesionales sobre PostgreSQL.
 * Los emails llegan ya normalizados (minúsculas) desde el dominio.
 */
export function createPostgresProfessionalRepository(pool: Pool): ProfessionalRepository {
  return {
    async upsertPending({ email, fullName }) {
      // Si el profesional ya está ACTIVE no se toca: el WHERE lo evita.
      await pool.query(
        `INSERT INTO professionals (email, full_name)
         VALUES ($1, $2)
         ON CONFLICT (email) DO UPDATE
           SET full_name = EXCLUDED.full_name, updated_at = now()
           WHERE professionals.status = 'PENDING_CONFIRMATION'`,
        [email, fullName]
      );
    },

    async attachSubject(email, subject) {
      await pool.query(
        `UPDATE professionals
            SET cognito_sub = $2, updated_at = now()
          WHERE email = $1 AND cognito_sub IS NULL`,
        [email, subject]
      );
    },

    async markConfirmed(email) {
      const result = await pool.query(
        `UPDATE professionals
            SET status = 'ACTIVE',
                confirmed_at = COALESCE(confirmed_at, now()),
                updated_at = now()
          WHERE email = $1`,
        [email]
      );
      return (result.rowCount ?? 0) > 0;
    }
  };
}
