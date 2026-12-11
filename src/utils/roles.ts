import type { UserRole } from '../types/discord';

export const BOOTSTRAP_OWNER_EMAIL = 'kamilggaze@gmail.com';

export interface RoleMeta {
  id: UserRole;
  label: string;
  textClass: string;
  badgeClass: string;
  rank: number;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  owner: {
    id: 'owner',
    label: 'Owner',
    textClass: 'text-[#F0B232]',
    badgeClass: 'bg-[#F0B232]/15 text-[#F0B232] border-[#F0B232]/40',
    rank: 4,
  },
  developer: {
    id: 'developer',
    label: 'Developer',
    textClass: 'text-[#38BDF8]',
    badgeClass: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
    rank: 3,
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    textClass: 'text-[#C084FC]',
    badgeClass: 'bg-[#A855F7]/15 text-[#D8B4FE] border-[#A855F7]/40',
    rank: 2,
  },
  member: {
    id: 'member',
    label: 'Member',
    textClass: 'text-[#DBDEE1]',
    badgeClass: 'bg-[#1E1F22] text-[#B5BAC1] border-[#3F4147]',
    rank: 1,
  },
  banned: {
    id: 'banned',
    label: 'Banned',
    textClass: 'text-[#F23F43] line-through',
    badgeClass: 'bg-[#F23F43]/15 text-[#FCA5A5] border-[#F23F43]/40',
    rank: 0,
  },
};

export const ASSIGNABLE_ROLES: UserRole[] = [
  'developer',
  'admin',
  'member',
  'banned',
];

export function isBootstrapOwnerEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === BOOTSTRAP_OWNER_EMAIL;
}

export function normalizeRole(role?: string | null): UserRole {
  if (
    role === 'owner' ||
    role === 'developer' ||
    role === 'admin' ||
    role === 'member' ||
    role === 'banned'
  ) {
    return role;
  }
  return 'member';
}

export function resolveEffectiveRole(
  globalRole?: string | null,
  memberRole?: string | null,
): UserRole {
  const g = normalizeRole(globalRole);
  const m = normalizeRole(memberRole);
  if (g === 'banned' || m === 'banned') return 'banned';
  return ROLE_META[g].rank >= ROLE_META[m].rank ? g : m;
}

export function canManageRoles(callerRole: UserRole): boolean {
  return (
    callerRole === 'owner' ||
    callerRole === 'developer' ||
    callerRole === 'admin'
  );
}

export function canAssignTargetRole(
  callerRole: UserRole,
  targetCurrentRole: UserRole,
  nextRole: UserRole,
  isSelf: boolean,
): boolean {
  if (isSelf) return false;
  if (!canManageRoles(callerRole)) return false;
  if (targetCurrentRole === 'owner' || nextRole === 'owner') return false;
  if (callerRole === 'owner') return true;
  if (callerRole === 'developer') return true;
  if (callerRole === 'admin') {
    return targetCurrentRole !== 'developer' && nextRole !== 'developer';
  }
  return false;
}
