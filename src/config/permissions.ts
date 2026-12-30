/**
 * Sistema de Permisos y Roles - VoluntALIA
 * 
 * Este archivo centraliza la configuración de permisos por rol.
 * Usado por componentes de navegación y protección de rutas.
 */

// ============================================================================
// ROLES
// ============================================================================

export const ROLES = {
  COORDINATOR: 'COORDINATOR',
  VOLUNTEER: 'VOLUNTEER',
  LEGAL: 'LEGAL',
  ADMIN: 'ADMIN', // Futuro
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];

// ============================================================================
// PERMISOS POR RUTA
// ============================================================================

/** Única página disponible mientras no se cambie la contraseña inicial. */
export const CHANGE_PASSWORD_PATH = '/change-password';

export const ROUTE_PERMISSIONS = {
  DASHBOARD: [ROLES.COORDINATOR, ROLES.VOLUNTEER, ROLES.LEGAL],
  PROFILE: [ROLES.COORDINATOR, ROLES.VOLUNTEER, ROLES.LEGAL],
  VOLUNTEERS: [ROLES.COORDINATOR],
  ACTIVITIES: [ROLES.COORDINATOR],
  PROJECTS: [ROLES.COORDINATOR, ROLES.VOLUNTEER],
  HOURS: [ROLES.COORDINATOR, ROLES.VOLUNTEER],
  RESOURCES: [ROLES.COORDINATOR, ROLES.VOLUNTEER, ROLES.LEGAL],
  NOTIFICATIONS: [ROLES.COORDINATOR, ROLES.VOLUNTEER, ROLES.LEGAL],
  SETTINGS: [ROLES.COORDINATOR, ROLES.VOLUNTEER, ROLES.LEGAL],
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Verifica si un rol es voluntario
 */
export const isVolunteer = (userRole: string | undefined): boolean => {
  return userRole === ROLES.VOLUNTEER;
};

/**
 * Verifica si un rol es coordinador: el único que sube recursos para todos,
 * decide cuáles son reservados y envía notificaciones
 */
export const isCoordinator = (userRole: string | undefined): boolean => {
  return userRole === ROLES.COORDINATOR;
};

/**
 * Verifica si un rol es legal: ve los documentos reservados y solo sube de ese tipo
 */
export const isLegal = (userRole: string | undefined): boolean => {
  return userRole === ROLES.LEGAL;
};

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  ROLES,
  ROUTE_PERMISSIONS,
  isVolunteer,
  isCoordinator,
  isLegal,
};
