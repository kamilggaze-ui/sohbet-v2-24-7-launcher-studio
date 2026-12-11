import { Ban, Code2, Crown, ShieldCheck, User } from 'lucide-react';
import type { UserRole } from '../types/discord';
import { ROLE_META, normalizeRole } from '../utils/roles';

interface RoleBadgeProps {
  role?: string | null;
  compact?: boolean;
  hideMember?: boolean;
}

const ROLE_DOT_CLASS: Record<UserRole, string> = {
  owner: 'bg-[#F0B232]',
  developer: 'bg-[#38BDF8]',
  admin: 'bg-[#C084FC]',
  member: 'bg-[#949BA4]',
  banned: 'bg-[#F23F43]',
};

const DISCORD_PILL_CLASS: Record<UserRole, string> = {
  owner: 'bg-[#1E1F22] border-[#F0B232]/45 text-[#FDE68A]',
  developer: 'bg-[#1E1F22] border-[#38BDF8]/45 text-[#BAE6FD]',
  admin: 'bg-[#1E1F22] border-[#C084FC]/45 text-[#E9D5FF]',
  member: 'bg-[#1E1F22] border-[#3F4147] text-[#B5BAC1]',
  banned: 'bg-[#2B1215] border-[#F23F43]/50 text-[#FCA5A5]',
};

export function RoleBadge({
  role,
  compact = false,
  hideMember = false,
}: RoleBadgeProps) {
  const normalized: UserRole = normalizeRole(role);
  if (hideMember && normalized === 'member') return null;
  const meta = ROLE_META[normalized];

  const Icon =
    normalized === 'owner'
      ? Crown
      : normalized === 'developer'
        ? Code2
        : normalized === 'admin'
          ? ShieldCheck
          : normalized === 'banned'
            ? Ban
            : User;

  return (
    <span
      className={`inline-flex items-center gap-1 border rounded font-semibold shrink-0 leading-none ${DISCORD_PILL_CLASS[normalized]} ${
        compact ? 'px-1.5 py-[3px] text-[9px]' : 'px-2 py-1 text-[10px]'
      }`}
    >
      <span
        className={`rounded-full shrink-0 ${ROLE_DOT_CLASS[normalized]} ${
          compact ? 'w-1.5 h-1.5' : 'w-2 h-2'
        }`}
      />
      <Icon className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      <span>{meta.label}</span>
    </span>
  );
}
