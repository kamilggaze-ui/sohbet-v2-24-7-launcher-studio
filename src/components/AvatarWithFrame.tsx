import { Crown, Flame, Gem, Snowflake, Sparkles, Zap } from 'lucide-react';
import type { UserStatus } from '../types/discord';
import {
  type FrameBadgeIcon,
  getFramePreset,
  parseCustomFrameId,
} from '../utils/discordCosmetics';

interface AvatarWithFrameProps {
  name: string;
  photoURL?: string;
  frameId?: string;
  status?: UserStatus;
  size?: 'sm' | 'md' | 'lg';
  statusBorderClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'S3';
}

function statusDotClass(status: UserStatus): string {
  if (status === 'online') return 'bg-[#23A55A]';
  if (status === 'idle') return 'bg-[#F0B232]';
  if (status === 'dnd') return 'bg-[#F23F43]';
  return 'bg-[#80848E]';
}

function SantaHatSvg({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 28 24" className={className} aria-hidden="true">
      {/* Red Hat Body */}
      <path d="M4 17 C6 6, 17 2, 24 8 C20 11, 18 14, 19 17 Z" fill="#DC2626" />
      {/* White Fur Trim */}
      <rect x="2" y="16" width="19" height="5" rx="2.5" fill="#FFFFFF" />
      {/* Pom-pom */}
      <circle cx="24.5" cy="8.5" r="3" fill="#FFFFFF" />
    </svg>
  );
}

function renderBadgeIcon(badge: Exclude<FrameBadgeIcon, 'none'>, size: 'sm' | 'md' | 'lg') {
  const iconClass = size === 'lg' ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5';
  if (badge === 'snowflake') return <Snowflake className={`${iconClass} text-[#38BDF8]`} />;
  if (badge === 'santa') return <SantaHatSvg className={size === 'lg' ? 'w-4 h-4' : 'w-3 h-3'} />;
  if (badge === 'crown') return <Crown className={`${iconClass} text-[#F59E0B]`} />;
  if (badge === 'flame') return <Flame className={`${iconClass} text-[#F97316]`} />;
  if (badge === 'spark') return <Sparkles className={`${iconClass} text-[#FACC15]`} />;
  if (badge === 'prism') return <Zap className={`${iconClass} text-[#22D3EE]`} />;
  return <Gem className={`${iconClass} text-[#34D399]`} />;
}

function AllSnowFrameOverlay({ size }: { size: 'sm' | 'md' | 'lg' }) {
  const insetClass =
    size === 'lg'
      ? '-inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)]'
      : size === 'md'
      ? '-inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)]'
      : '-inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)]';

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`pointer-events-none absolute ${insetClass} z-20 overflow-visible`}
    >
      {/* Full-circle icy snow base halo */}
      <circle
        cx="60"
        cy="60"
        r="53"
        fill="none"
        stroke="#BAE6FD"
        strokeWidth="3.5"
        opacity="0.7"
      />

      {/* Fluffy Snow Pile Crowned Around Top & Sides */}
      <path
        d="M12 52 C14 23, 35 7, 60 7 C85 7, 106 23, 108 52 C104 42, 95 45, 91 34 C84 22, 74 22, 66 19 C57 16, 47 21, 38 23 C29 26, 22 36, 17 44 Z"
        fill="#FFFFFF"
      />
      <path
        d="M18 46 C23 26, 41 13, 60 13 C79 13, 97 26, 102 46"
        fill="none"
        stroke="#E0F2FE"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Side & Bottom Snow Drifts + Icicles */}
      <path
        d="M14 75 C11 86, 22 98, 33 102 C36 108, 43 108, 48 106 C54 111, 65 111, 72 106 C79 108, 86 105, 89 100 C99 95, 107 85, 105 74 C98 86, 86 98, 60 100 C34 98, 22 87, 14 75 Z"
        fill="#F0F9FF"
      />

      {/* Hanging Crystal Icicles */}
      <polygon points="20,48 24,48 22,62" fill="#E0F2FE" />
      <polygon points="28,100 33,102 30,113" fill="#BAE6FD" />
      <polygon points="56,107 62,107 59,117" fill="#E0F2FE" />
      <polygon points="88,99 93,97 91,110" fill="#BAE6FD" />
      <polygon points="96,46 101,48 99,61" fill="#E0F2FE" />

      {/* 6-pointed Snowflake Crystals Around Perimeter */}
      <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" className="animate-star-twinkle">
        <line x1="15" y1="30" x2="15" y2="40" />
        <line x1="10.7" y1="32.5" x2="19.3" y2="37.5" />
        <line x1="19.3" y1="32.5" x2="10.7" y2="37.5" />
      </g>
      <g
        stroke="#BAE6FD"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="animate-star-twinkle"
        style={{ animationDelay: '0.8s' }}
      >
        <line x1="103" y1="82" x2="103" y2="92" />
        <line x1="98.7" y1="84.5" x2="107.3" y2="89.5" />
        <line x1="107.3" y1="84.5" x2="98.7" y2="89.5" />
      </g>
      <g
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="animate-star-twinkle"
        style={{ animationDelay: '0.4s' }}
      >
        <line x1="60" y1="3" x2="60" y2="11" />
        <line x1="56.5" y1="5" x2="63.5" y2="9" />
        <line x1="63.5" y1="5" x2="56.5" y2="9" />
      </g>

      {/* Soft Snow Dots Around Frame */}
      <circle cx="11" cy="61" r="2.6" fill="#FFFFFF" />
      <circle cx="109" cy="62" r="2.6" fill="#FFFFFF" />
      <circle cx="38" cy="14" r="2.3" fill="#E0F2FE" />
      <circle cx="84" cy="15" r="2.4" fill="#FFFFFF" />
    </svg>
  );
}

function FestiveRimDecoration({
  festiveStyle,
  size,
}: {
  festiveStyle: 'ny-all-snow' | 'ny-frost' | 'ny-santa' | 'ny-firework' | 'ny-globe';
  size: 'sm' | 'md' | 'lg';
}) {
  if (festiveStyle === 'ny-all-snow') {
    return <AllSnowFrameOverlay size={size} />;
  }

  if (festiveStyle === 'ny-santa') {
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] z-10 overflow-visible"
      >
        {/* Festive Holly Leaves & Berries at Bottom-Left */}
        <ellipse cx="22" cy="86" rx="7" ry="3.5" transform="rotate(-25 22 86)" fill="#16A34A" />
        <ellipse cx="32" cy="91" rx="7" ry="3.5" transform="rotate(18 32 91)" fill="#15803D" />
        <circle cx="27" cy="88" r="2.6" fill="#EF4444" />
        <circle cx="23" cy="90" r="2" fill="#DC2626" />
      </svg>
    );
  }

  if (festiveStyle === 'ny-frost' || festiveStyle === 'ny-globe') {
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] z-10"
      >
        <circle cx="16" cy="24" r="2.2" fill="#E0F2FE" className="animate-star-twinkle" />
        <circle
          cx="18"
          cy="78"
          r="2"
          fill="#7DD3FC"
          className="animate-star-twinkle"
          style={{ animationDelay: '0.7s' }}
        />
        <circle
          cx="82"
          cy="18"
          r="1.8"
          fill="#FFFFFF"
          className="animate-star-twinkle"
          style={{ animationDelay: '1.2s' }}
        />
      </svg>
    );
  }

  // 'ny-firework'
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] z-10"
    >
      <circle cx="14" cy="20" r="2.4" fill="#FACC15" className="animate-star-twinkle" />
      <circle
        cx="84"
        cy="78"
        r="2.2"
        fill="#F472B6"
        className="animate-star-twinkle"
        style={{ animationDelay: '0.5s' }}
      />
      <circle
        cx="20"
        cy="82"
        r="2"
        fill="#38BDF8"
        className="animate-star-twinkle"
        style={{ animationDelay: '1.1s' }}
      />
    </svg>
  );
}

export function AvatarWithFrame({
  name,
  photoURL,
  frameId,
  status,
  size = 'md',
  statusBorderClass = 'border-[#2B2D31]',
}: AvatarWithFrameProps) {
  const custom = parseCustomFrameId(frameId);
  const preset = custom ? null : getFramePreset(frameId);

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
      ? 'w-20 h-20 text-2xl'
      : 'w-10 h-10 text-xs';

  const outerPadClass =
    size === 'lg' ? 'p-[3.5px]' : size === 'md' ? 'p-[2.5px]' : 'p-[2px]';

  const badgeSize =
    size === 'lg'
      ? 'w-7 h-7 -top-2 -right-2'
      : size === 'md'
      ? 'w-4.5 h-4.5 -top-1 -right-1'
      : 'w-3.5 h-3.5 -top-1 -right-1';

  const statusSize =
    size === 'lg'
      ? 'w-5 h-5 border-4'
      : size === 'md'
      ? 'w-3 h-3 border-2'
      : 'w-2.5 h-2.5 border-2';

  const badgeIcon: FrameBadgeIcon = custom
    ? custom.badge
    : preset?.badgeIcon || 'none';

  const hasSpinRing =
    (custom && custom.effect === 'spin') || Boolean(preset?.conicGradient);

  const conicBg = custom
    ? `conic-gradient(from 0deg, ${custom.color}, #FFFFFF, ${custom.color}99, ${custom.color})`
    : preset?.conicGradient;

  const glowColor = custom ? custom.color : preset?.glowHex;

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      {preset?.festiveStyle &&
        (preset.festiveStyle === 'ny-all-snow' || size !== 'sm') && (
          <FestiveRimDecoration festiveStyle={preset.festiveStyle} size={size} />
        )}

      {/* Special Santa Hat perched cleanly on top-left for large/medium ny-santa */}
      {preset?.festiveStyle === 'ny-santa' && (
        <SantaHatSvg
          className={`pointer-events-none absolute z-20 -rotate-12 drop-shadow ${
            size === 'lg'
              ? 'w-9 h-8 -top-4 -left-2'
              : size === 'md'
              ? 'w-5 h-4.5 -top-2 -left-1'
              : 'w-4 h-3.5 -top-1.5 -left-1'
          }`}
        />
      )}

      {/* Orbital Rotating Ring or Custom/Preset Halo */}
      {hasSpinRing && conicBg ? (
        <div
          className={`relative rounded-full ${outerPadClass}`}
          style={{
            boxShadow: glowColor ? `0 0 15px ${glowColor}99` : undefined,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full animate-frame-spin"
            style={{ backgroundImage: conicBg }}
          />
          <div
            className={`relative rounded-full overflow-hidden flex items-center justify-center bg-[#5865F2] text-white font-bold ${sizeClass}`}
          >
            {photoURL ? (
              <img
                src={photoURL}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(name)}</span>
            )}
          </div>
        </div>
      ) : custom ? (
        <div
          className={`relative rounded-full overflow-hidden flex items-center justify-center bg-[#5865F2] text-white font-bold ${sizeClass} ${
            custom.effect === 'pulse' ? 'animate-frame-pulse' : ''
          }`}
          style={{
            boxShadow:
              custom.effect === 'double'
                ? `0 0 0 2px #1E1F22, 0 0 0 4px ${custom.color}, 0 0 14px ${custom.color}99`
                : `0 0 0 2.5px ${custom.color}, 0 0 12px ${custom.color}88`,
          }}
        >
          {photoURL ? (
            <img
              src={photoURL}
              alt={name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{getInitials(name)}</span>
          )}
        </div>
      ) : (
        <div
          className={`rounded-full overflow-hidden flex items-center justify-center bg-[#5865F2] text-white font-bold ${sizeClass} ${
            preset?.ringClass || ''
          }`}
        >
          {photoURL ? (
            <img
              src={photoURL}
              alt={name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{getInitials(name)}</span>
          )}
        </div>
      )}

      {badgeIcon !== 'none' && preset?.festiveStyle !== 'ny-santa' && (
        <span
          aria-hidden="true"
          className={`absolute ${badgeSize} rounded-full bg-[#1E1F22] border border-[#3F4147] flex items-center justify-center shadow z-20`}
        >
          {renderBadgeIcon(badgeIcon, size)}
        </span>
      )}

      {status && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 rounded-full z-20 ${statusSize} ${statusBorderClass} ${statusDotClass(
            status,
          )}`}
        />
      )}
    </div>
  );
}
