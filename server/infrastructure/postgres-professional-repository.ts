import 'server-only';
import type { Pool } from 'pg';
import type { ProfessionalReader, ProfessionalRepository } from '../application/ports';
import type { Professional } from '../domain/professional';

/**
 * Repositorio de profesionales sobre PostgreSQL.
 * Los emails llegan ya normalizados (minúsculas) desde el dominio.
 */
const SELECT_PROFESSIONAL = `SELECT id, email, full_name AS "fullName", role, status FROM professionals`;

export function createPostgresProfessionalRepository(
  pool: Pool
): ProfessionalRepository & ProfessionalReader {
  return {
    async findByEmail(email) {
      const result = await pool.query<Professional>(`${SELECT_PROFESSIONAL} WHERE email = $1`, [email]);
      return result.rows[0] ?? null;
    },

    async findById(id) {
      // Un id con formato inválido no es un error: simplemente no existe.
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const result = await pool.query<Professional>(`${SELECT_PROFESSIONAL} WHERE id = $1`, [id]);
      return result.rows[0] ?? null;
    },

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
