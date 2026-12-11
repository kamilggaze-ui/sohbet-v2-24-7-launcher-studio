import { useMemo, useState } from 'react';
import { Search, ShieldCheck, X } from 'lucide-react';
import type { UserProfile, UserRole } from '../types/discord';
import {
  ASSIGNABLE_ROLES,
  ROLE_META,
  canAssignTargetRole,
  normalizeRole,
  resolveEffectiveRole,
} from '../utils/roles';
import { AvatarWithFrame } from './AvatarWithFrame';
import { RoleBadge } from './RoleBadge';

interface RoleManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: UserProfile[];
  myUid: string;
  callerRole: UserRole;
  serverRoleByUid?: Map<string, UserRole>;
  onChangeRole: (targetUid: string, nextRole: UserRole) => Promise<void>;
}

export function RoleManagerModal({
  isOpen,
  onClose,
  users,
  myUid,
  callerRole,
  serverRoleByUid,
  onChangeRole,
}: RoleManagerModalProps) {
  const [search, setSearch] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const enrichedUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .map((u) => {
        const effectiveRole = resolveEffectiveRole(
          u.role,
          serverRoleByUid?.get(u.uid),
        );
        return { user: u, role: effectiveRole };
      })
      .filter(({ user: u }) => {
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rankDiff = ROLE_META[b.role].rank - ROLE_META[a.role].rank;
        if (rankDiff !== 0) return rankDiff;
        return a.user.displayName.localeCompare(b.user.displayName);
      });
  }, [users, serverRoleByUid, search]);

  const counts = useMemo(() => {
    const map: Record<UserRole, number> = {
      owner: 0,
      developer: 0,
      admin: 0,
      member: 0,
      banned: 0,
    };
    for (const u of users) {
      const r = resolveEffectiveRole(u.role, serverRoleByUid?.get(u.uid));
      map[r] += 1;
    }
    return map;
  }, [users, serverRoleByUid]);

  if (!isOpen) return null;

  const handleSelectRole = async (targetUid: string, nextRole: UserRole) => {
    if (busyUid) return;
    setBusyUid(targetUid);
    setStatusError(null);
    try {
      await onChangeRole(targetUid, nextRole);
    } catch {
      setStatusError('Rol yenilənərkən icazə xətası baş verdi.');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden text-[#DBDEE1] shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1F2023] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#C084FC]" />
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                Rol İdarəetməsi
              </h2>
              <p className="text-[11px] text-[#949BA4]">
                Yalnız Owner, Developer və Admin rolları dəyişə bilər
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <RoleBadge role={callerRole} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 py-3 border-b border-[#1F2023] bg-[#2B2D31] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {(['owner', 'developer', 'admin', 'member', 'banned'] as UserRole[]).map(
              (r) => (
                <div
                  key={r}
                  className="inline-flex items-center gap-1.5 bg-[#1E1F22] border border-[#1F2023] px-2 py-1 rounded-md"
                >
                  <RoleBadge role={r} compact />
                  <span className="font-mono text-white font-semibold tabular-nums">
                    {counts[r]}
                  </span>
                </div>
              ),
            )}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#949BA4] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="İstifadəçi adı və ya @handle axtar..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
            />
          </div>

          {statusError && (
            <p className="text-xs text-[#FCA5A5] bg-[#F23F43]/10 border border-[#F23F43]/30 px-3 py-1.5 rounded-md">
              {statusError}
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {enrichedUsers.length === 0 ? (
            <p className="text-xs text-[#949BA4] text-center py-8">
              Axtarışa uyğun istifadəçi tapılmadı.
            </p>
          ) : (
            enrichedUsers.map(({ user: target, role: targetRole }) => {
              const isSelf = target.uid === myUid;
              const isOwnerTarget = normalizeRole(targetRole) === 'owner';
              const isRowBusy = busyUid === target.uid;

              return (
                <div
                  key={target.uid}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarWithFrame
                      name={target.displayName}
                      photoURL={target.photoURL}
                      frameId={target.frameId}
                      status={target.status}
                      size="sm"
                      statusBorderClass="border-[#2B2D31]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-semibold truncate ${ROLE_META[targetRole].textClass}`}
                        >
                          {target.displayName}
                        </span>
                        <RoleBadge role={targetRole} compact />
                        {isSelf && (
                          <span className="text-[10px] font-mono text-[#949BA4]">
                            (Siz)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-[#949BA4] truncate">
                        @{target.username}
                      </p>
                    </div>
                  </div>

                  {isOwnerTarget ? (
                    <span className="text-[11px] font-semibold text-[#F0B232] shrink-0">
                      Əsas Sahib (Dəyişdirilməz)
                    </span>
                  ) : isSelf ? (
                    <span className="text-[11px] text-[#949BA4] shrink-0">
                      Öz rolunuzu dəyişə bilməzsiniz
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {ASSIGNABLE_ROLES.map((opt) => {
                        const allowed = canAssignTargetRole(
                          callerRole,
                          targetRole,
                          opt,
                          isSelf,
                        );
                        const active = targetRole === opt;
                        const activeBtnClass =
                          opt === 'banned'
                            ? 'bg-[#F23F43] border-[#F23F43] text-white'
                            : opt === 'developer'
                              ? 'bg-[#0284C7] border-[#38BDF8] text-white'
                              : opt === 'admin'
                                ? 'bg-[#9333EA] border-[#C084FC] text-white'
                                : 'bg-[#5865F2] border-[#5865F2] text-white';

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={!allowed || isRowBusy}
                            onClick={() => void handleSelectRole(target.uid, opt)}
                            className={`px-2 py-1 text-[11px] font-semibold rounded border transition-colors ${
                              active
                                ? activeBtnClass
                                : allowed
                                  ? 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1] hover:text-white hover:border-[#4E5058] cursor-pointer'
                                  : 'bg-[#1E1F22]/50 border-[#1F2023] text-[#6D6F78] opacity-50 cursor-not-allowed'
                            }`}
                          >
                            {ROLE_META[opt].label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
