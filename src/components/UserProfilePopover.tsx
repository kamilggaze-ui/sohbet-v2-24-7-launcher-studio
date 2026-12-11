import { useState } from 'react';
import { MessageSquare, ShieldCheck, Snowflake, X } from 'lucide-react';
import type { ServerTagIcon, UserProfile, UserRole } from '../types/discord';
import { isSnowyProfile } from '../utils/discordCosmetics';
import {
  ASSIGNABLE_ROLES,
  ROLE_META,
  canAssignTargetRole,
  canManageRoles,
  normalizeRole,
} from '../utils/roles';
import { AvatarWithFrame } from './AvatarWithFrame';
import { BannerDisplay } from './BannerDisplay';
import { RoleBadge } from './RoleBadge';
import { ServerTagBadge } from './ServerTagBadge';
import { SnowfallEffect } from './SnowfallEffect';

interface UserProfilePopoverProps {
  profile: UserProfile | null;
  role?: UserRole;
  callerRole?: UserRole;
  serverTag?: {
    tagText?: string;
    tagColor?: string;
    tagIcon?: ServerTagIcon;
  };
  isSelf: boolean;
  onClose: () => void;
  onStartDm: (uid: string) => void;
  onEditSelf: () => void;
  onChangeRole?: (targetUid: string, nextRole: UserRole) => Promise<void>;
}

function statusLabel(status: UserProfile['status']): string {
  if (status === 'online') return 'Onlayn';
  if (status === 'idle') return 'Kənarda';
  if (status === 'dnd') return 'Narahat etməyin';
  return 'Oflayn';
}

export function UserProfilePopover({
  profile,
  role,
  callerRole = 'member',
  serverTag,
  isSelf,
  onClose,
  onStartDm,
  onEditSelf,
  onChangeRole,
}: UserProfilePopoverProps) {
  const [updatingRole, setUpdatingRole] = useState(false);

  if (!profile) return null;

  const targetRole = normalizeRole(role || profile.role);
  const showSnowEffect = isSnowyProfile(profile.bannerId, profile.frameId);
  const canEditTargetRole =
    Boolean(onChangeRole) &&
    !isSelf &&
    canManageRoles(callerRole) &&
    targetRole !== 'owner';

  const handleRolePick = async (nextRole: UserRole) => {
    if (!onChangeRole || updatingRole) return;
    if (!canAssignTargetRole(callerRole, targetRole, nextRole, isSelf)) return;
    setUpdatingRole(true);
    try {
      await onChangeRole(profile.uid, nextRole);
    } finally {
      setUpdatingRole(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative bg-[#232428] border border-[#1F2023] rounded-xl max-w-sm w-full overflow-hidden shadow-2xl text-[#DBDEE1]"
        onClick={(e) => e.stopPropagation()}
      >
        {showSnowEffect && <SnowfallEffect />}
        {/* Banner */}
        <div className="relative h-28 overflow-hidden">
          <BannerDisplay
            bannerId={profile.bannerId}
            bannerUrl={profile.bannerUrl}
            alt={`${profile.displayName} banneri`}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/75 cursor-pointer z-20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Overlapping Avatar + Frame */}
        <div className="px-5 pb-5">
          <div className="-mt-11 mb-3 flex items-end justify-between gap-2">
            <div className="p-1 rounded-full bg-[#232428]">
              <AvatarWithFrame
                name={profile.displayName}
                photoURL={profile.photoURL}
                frameId={profile.frameId}
                status={profile.status}
                size="lg"
                statusBorderClass="border-[#232428]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {profile.ny2026Premium && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E0F2FE] bg-gradient-to-r from-[#0C4A6E] to-[#1E3A8A] border border-[#38BDF8]/50 px-2 py-1 rounded-md shadow-sm">
                  <Snowflake className="w-3 h-3 text-[#38BDF8]" />
                  <span>2026 New Year · Premium</span>
                </span>
              )}
              <RoleBadge role={targetRole} />
            </div>
          </div>

          {/* Info Card */}
          <div className="bg-[#111214] border border-[#1F2023] rounded-lg p-4 space-y-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white leading-tight">
                  {profile.displayName}
                </h3>
                {serverTag?.tagText && (
                  <ServerTagBadge
                    tagText={serverTag.tagText}
                    tagColor={serverTag.tagColor}
                    tagIcon={serverTag.tagIcon}
                    size="sm"
                  />
                )}
              </div>
              <p className="text-xs text-[#B5BAC1] font-mono">
                @{profile.username} · {statusLabel(profile.status)}
              </p>
            </div>

            {profile.ny2026Premium && (
              <div className="px-2.5 py-2 rounded-md bg-gradient-to-r from-[#0F172A] to-[#1E293B] border border-[#38BDF8]/30 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#BAE6FD]">
                  2026 New Year · Premium Collections
                </span>
                <span className="text-[10px] font-mono text-[#FACC15]">ÖZƏL</span>
              </div>
            )}

            <div className="pt-2 border-t border-[#232428] space-y-1">
              <p className="text-[11px] font-semibold text-[#B5BAC1]">HAQQINDA</p>
              <p className="text-xs text-[#DBDEE1] leading-relaxed">
                {profile.bio?.trim() || 'Sohbet v3 istifadəçisi.'}
              </p>
            </div>

            {canEditTargetRole && (
              <div className="pt-2 border-t border-[#232428] space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B5BAC1]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C084FC]" />
                  <span>ROL TƏYİN ET</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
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
                        disabled={!allowed || updatingRole}
                        onClick={() => void handleRolePick(opt)}
                        className={`py-1.5 px-1 text-[10px] font-semibold rounded border transition-colors ${
                          active
                            ? activeBtnClass
                            : allowed
                              ? 'bg-[#1E1F22] border-[#2B2D31] text-[#B5BAC1] hover:text-white cursor-pointer'
                              : 'bg-[#1E1F22]/40 border-[#1F2023] text-[#6D6F78] opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {ROLE_META[opt].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-2">
              {isSelf ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditSelf();
                  }}
                  className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md transition-colors cursor-pointer"
                >
                  Profili, Banneri və Çərçivəni Düzəlt
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onStartDm(profile.uid);
                    onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Şəxsi Mesaj Göndər</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
