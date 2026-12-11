import { Crown, Flame, Shield, Snowflake, Star, Zap } from 'lucide-react';
import type { ServerTagIcon } from '../types/discord';

export interface TagColorOption {
  hex: string;
  label: string;
  iconTextClass: string;
  pillClass: string;
  swatchClass: string;
}

export const SERVER_TAG_COLORS: TagColorOption[] = [
  {
    hex: '#5865F2',
    label: 'Blurple',
    iconTextClass: 'text-[#818CF8]',
    pillClass: 'bg-[#1E1F22] border-[#5865F2]/50 text-[#E0E7FF]',
    swatchClass: 'bg-[#5865F2]',
  },
  {
    hex: '#38BDF8',
    label: 'Buz Mavi',
    iconTextClass: 'text-[#38BDF8]',
    pillClass: 'bg-[#1E1F22] border-[#38BDF8]/50 text-[#E0F2FE]',
    swatchClass: 'bg-[#38BDF8]',
  },
  {
    hex: '#F0B232',
    label: 'Qızıl',
    iconTextClass: 'text-[#F0B232]',
    pillClass: 'bg-[#1E1F22] border-[#F0B232]/50 text-[#FEF3C7]',
    swatchClass: 'bg-[#F0B232]',
  },
  {
    hex: '#23A55A',
    label: 'Yaşıl',
    iconTextClass: 'text-[#23A55A]',
    pillClass: 'bg-[#1E1F22] border-[#23A55A]/50 text-[#DCFCE7]',
    swatchClass: 'bg-[#23A55A]',
  },
  {
    hex: '#EC4899',
    label: 'Neon Çəhrayı',
    iconTextClass: 'text-[#F472B6]',
    pillClass: 'bg-[#1E1F22] border-[#EC4899]/50 text-[#FCE7F3]',
    swatchClass: 'bg-[#EC4899]',
  },
  {
    hex: '#EF4444',
    label: 'Alov Qırmızı',
    iconTextClass: 'text-[#F87171]',
    pillClass: 'bg-[#1E1F22] border-[#EF4444]/50 text-[#FEE2E2]',
    swatchClass: 'bg-[#EF4444]',
  },
];

export const SERVER_TAG_ICONS: { id: ServerTagIcon; label: string }[] = [
  { id: 'zap', label: 'İldırım' },
  { id: 'crown', label: 'Tac' },
  { id: 'flame', label: 'Alov' },
  { id: 'shield', label: 'Qalxan' },
  { id: 'star', label: 'Ulduz' },
  { id: 'snowflake', label: 'Qar' },
];

export function sanitizeServerTagText(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 5);
}

export function renderTagIcon(icon: ServerTagIcon | undefined, className: string) {
  switch (icon) {
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'zap':
    default:
      return <Zap className={className} />;
  }
}

interface ServerTagBadgeProps {
  tagText?: string;
  tagColor?: string;
  tagIcon?: ServerTagIcon;
  size?: 'xs' | 'sm' | 'md';
}

export function ServerTagBadge({
  tagText,
  tagColor = '#5865F2',
  tagIcon = 'zap',
  size = 'sm',
}: ServerTagBadgeProps) {
  const cleaned = sanitizeServerTagText(tagText || '');
  if (!cleaned) return null;

  const colorDef =
    SERVER_TAG_COLORS.find(
      (c) => c.hex.toLowerCase() === tagColor.toLowerCase(),
    ) || SERVER_TAG_COLORS[0];

  const sizeClass =
    size === 'xs'
      ? 'px-1 py-[1px] text-[9px] gap-0.5'
      : size === 'md'
        ? 'px-2 py-[3px] text-[11px] gap-1'
        : 'px-1.5 py-[2px] text-[10px] gap-1';

  const iconClass =
    size === 'xs'
      ? 'w-2.5 h-2.5'
      : size === 'md'
        ? 'w-3.5 h-3.5'
        : 'w-3 h-3';

  return (
    <span
      title={`Server Tagı: ${cleaned}`}
      className={`inline-flex items-center border rounded font-bold tracking-wide uppercase leading-none shrink-0 shadow-sm ${colorDef.pillClass} ${sizeClass}`}
    >
      {renderTagIcon(tagIcon, `${iconClass} ${colorDef.iconTextClass} shrink-0`)}
      <span>{cleaned}</span>
    </span>
  );
}
