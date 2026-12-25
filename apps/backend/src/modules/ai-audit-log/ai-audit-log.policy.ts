import { TRole } from '../../types/jsonwebtoken.type';

// Shared by every ai-* module.
export const AI_ADMIN_ROLES: TRole[] = ['super-admin', 'admin'];
export const AI_READ_ROLES: TRole[] = ['super-admin', 'admin', 'editor'];
