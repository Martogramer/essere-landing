/**
 * Dominio: profesional de ESSERE.
 *
 * El rol y el estado NUNCA vienen del cliente. El registro público siempre
 * crea un PROFESSIONAL en estado PENDING_CONFIRMATION; promover a ADMIN se
 * hace a mano en la base (ver docs/SETUP-AWS.md).
 */
export const PROFESSIONAL_ROLES = ['ADMIN', 'PROFESSIONAL'] as const;
export type ProfessionalRole = (typeof PROFESSIONAL_ROLES)[number];

export const PROFESSIONAL_STATUSES = ['PENDING_CONFIRMATION', 'ACTIVE'] as const;
export type ProfessionalStatus = (typeof PROFESSIONAL_STATUSES)[number];
