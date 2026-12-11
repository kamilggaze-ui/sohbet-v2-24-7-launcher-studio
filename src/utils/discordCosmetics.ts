export interface BannerPreset {
  id: string;
  label: string;
  gradientClass: string;
  accentHex: string;
  overlayGrid?: boolean;
  themeScene?: 'ny-snow' | 'ny-fireworks' | 'ny-gold';
  premiumCollection?: '2026-new-year';
}

export type BannerPattern = 'wave' | 'shimmer' | 'radial' | 'grid';

export interface CustomBannerConfig {
  color1: string;
  color2: string;
  pattern: BannerPattern;
}

export type FrameBadgeIcon =
  | 'none'
  | 'crown'
  | 'spark'
  | 'flame'
  | 'prism'
  | 'gem'
  | 'snowflake'
  | 'santa';
export type FrameEffect = 'spin' | 'pulse' | 'double' | 'solid';

export interface FramePreset {
  id: string;
  label: string;
  ringClass: string;
  conicGradient?: string;
  glowHex?: string;
  badgeIcon?: Exclude<FrameBadgeIcon, 'none'>;
  festiveStyle?: 'ny-all-snow' | 'ny-frost' | 'ny-santa' | 'ny-firework' | 'ny-globe';
  premiumCollection?: '2026-new-year';
}

export const NY_2026_COLLECTION_TITLE = '2026 New Year · Premium Collections';

export function isNewYear2026EventActive(now: Date = new Date()): boolean {
  const start = Date.UTC(2026, 11, 1, 0, 0, 0); // Dec 1, 2026
  const end = Date.UTC(2027, 0, 20, 23, 59, 59); // Jan 20, 2027
  const ts = now.getTime();
  return ts >= start && ts <= end;
}

export function isPremiumNewYearId(id?: string): boolean {
  return Boolean(id && id.startsWith('ny-'));
}

export interface CustomFrameConfig {
  color: string;
  effect: FrameEffect;
  badge: FrameBadgeIcon;
}

export interface GifPreset {
  id: string;
  title: string;
  category: 'Hamısı' | 'Salam' | 'Gülüş' | 'Reaksiya' | 'Kod & Oyun';
  caption: string;
  bgClass: string;
  animationClass: string;
  emoji: string;
}

export interface ReactionDef {
  key: 'like' | 'heart' | 'laugh' | 'fire' | 'rocket' | 'eyes';
  emoji: string;
  label: string;
}

export const BANNER_PATTERNS: { id: BannerPattern; label: string }[] = [
  { id: 'wave', label: 'Dalğa' },
  { id: 'shimmer', label: 'Parıltı' },
  { id: 'radial', label: 'Mərkəzi İşıq' },
  { id: 'grid', label: 'Kiber Şəbəkə' },
];

export const FRAME_EFFECTS: { id: FrameEffect; label: string }[] = [
  { id: 'spin', label: 'Fırlanan' },
  { id: 'pulse', label: 'Nəbz' },
  { id: 'double', label: 'İkiqat Halqa' },
  { id: 'solid', label: 'Sabit' },
];

export const FRAME_BADGES: { id: FrameBadgeIcon; label: string }[] = [
  { id: 'none', label: 'Yoxdur' },
  { id: 'snowflake', label: 'Qar' },
  { id: 'santa', label: 'Yeni İl' },
  { id: 'crown', label: 'Tac' },
  { id: 'flame', label: 'Alov' },
  { id: 'spark', label: 'Ulduz' },
  { id: 'prism', label: 'İldırım' },
  { id: 'gem', label: 'Brilyant' },
];

export const REACTION_DEFS: ReactionDef[] = [
  { key: 'like', emoji: '👍', label: 'Bəyəndim' },
  { key: 'heart', emoji: '❤️', label: 'Sevdim' },
  { key: 'laugh', emoji: '😂', label: 'Gülməli' },
  { key: 'fire', emoji: '🔥', label: 'Alov' },
  { key: 'rocket', emoji: '🚀', label: 'Raket' },
  { key: 'eyes', emoji: '👀', label: 'Maraqlı' },
];

export const DISCORD_BANNERS: BannerPreset[] = [
  {
    id: 'ny-snow-night',
    label: 'Yeni İl · Qarlı',
    gradientClass: 'bg-gradient-to-b from-[#081226] via-[#13294B] to-[#1E3A5F]',
    accentHex: '#38BDF8',
    themeScene: 'ny-snow',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'ny-fireworks',
    label: 'Yeni İl · Atəşfəşan',
    gradientClass: 'bg-gradient-to-br from-[#0A0F29] via-[#2B1055] to-[#4A154B]',
    accentHex: '#FACC15',
    themeScene: 'ny-fireworks',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'ny-pine-gold',
    label: 'Yeni İl · Yolka',
    gradientClass: 'bg-gradient-to-r from-[#062C22] via-[#0F5132] to-[#78350F]',
    accentHex: '#F59E0B',
    themeScene: 'ny-gold',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'blurple-wave',
    label: 'Nitro Blurple',
    gradientClass:
      'bg-gradient-to-r from-[#5865F2] via-[#7C3AED] to-[#4F46E5] bg-[length:200%_200%] animate-banner-pan',
    accentHex: '#5865F2',
  },
  {
    id: 'cyber-grid',
    label: 'Kiber Şəbəkə',
    gradientClass:
      'bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#06B6D4] bg-[length:200%_200%] animate-banner-pan',
    accentHex: '#06B6D4',
    overlayGrid: true,
  },
  {
    id: 'sunset-glow',
    label: 'Qürub Alovu',
    gradientClass:
      'bg-gradient-to-r from-[#F97316] via-[#E11D48] to-[#9333EA] bg-[length:200%_200%] animate-banner-pan',
    accentHex: '#F97316',
  },
  {
    id: 'emerald-aurora',
    label: 'Zümrüd Şəfəqi',
    gradientClass:
      'bg-gradient-to-r from-[#059669] via-[#0D9488] to-[#2563EB] bg-[length:200%_200%] animate-banner-pan',
    accentHex: '#10B981',
  },
  {
    id: 'crimson-pulse',
    label: 'Qırmızı Nəbz',
    gradientClass:
      'bg-gradient-to-r from-[#991B1B] via-[#DB2777] to-[#7C2D12] bg-[length:200%_200%] animate-banner-pan',
    accentHex: '#E11D48',
  },
  {
    id: 'obsidian-gold',
    label: 'Qızıl Gecə',
    gradientClass:
      'bg-gradient-to-r from-[#18181B] via-[#78350F] to-[#F59E0B] bg-[length:200%_200%] animate-banner-pan',
    accentHex: '#F59E0B',
    overlayGrid: true,
  },
];

export const AVATAR_FRAMES: FramePreset[] = [
  {
    id: 'none',
    label: 'Çərçivəsiz',
    ringClass: '',
  },
  {
    id: 'ny-snow-drift',
    label: 'Bütün Qar',
    ringClass: 'ring-2 ring-white shadow-[0_0_16px_rgba(186,230,253,0.95)]',
    conicGradient:
      'conic-gradient(from 0deg, #FFFFFF, #BAE6FD, #7DD3FC, #FFFFFF, #E0F2FE, #FFFFFF)',
    glowHex: '#BAE6FD',
    badgeIcon: 'snowflake',
    festiveStyle: 'ny-all-snow',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'ny-frost-wreath',
    label: 'Yeni İl · Buz',
    ringClass: 'ring-2 ring-[#38BDF8]',
    conicGradient:
      'conic-gradient(from 0deg, #38BDF8, #E0F2FE, #0284C7, #BAE6FD, #38BDF8)',
    glowHex: '#38BDF8',
    badgeIcon: 'snowflake',
    festiveStyle: 'ny-frost',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'ny-santa-crown',
    label: 'Yeni İl · Şaxta',
    ringClass: 'ring-2 ring-[#EF4444]',
    conicGradient:
      'conic-gradient(from 0deg, #DC2626, #FFFFFF, #16A34A, #FACC15, #DC2626)',
    glowHex: '#EF4444',
    badgeIcon: 'santa',
    festiveStyle: 'ny-santa',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'ny-firework-halo',
    label: 'Yeni İl · Zər',
    ringClass: 'ring-2 ring-[#FACC15]',
    conicGradient:
      'conic-gradient(from 0deg, #FACC15, #F97316, #EC4899, #38BDF8, #FACC15)',
    glowHex: '#FACC15',
    badgeIcon: 'spark',
    festiveStyle: 'ny-firework',
    premiumCollection: '2026-new-year',
  },
  {
    id: 'blurple-ring',
    label: 'Nitro Halqa',
    ringClass:
      'ring-2 ring-[#5865F2] shadow-[0_0_14px_rgba(88,101,242,0.8)] animate-frame-pulse',
    conicGradient: 'conic-gradient(from 0deg, #5865F2, #A855F7, #22D3EE, #5865F2)',
    glowHex: '#5865F2',
    badgeIcon: 'spark',
  },
  {
    id: 'gold-crown',
    label: 'Qızıl Tac',
    ringClass:
      'ring-2 ring-[#F59E0B] shadow-[0_0_14px_rgba(245,158,11,0.8)]',
    conicGradient: 'conic-gradient(from 0deg, #F59E0B, #FEF08A, #D97706, #F59E0B)',
    glowHex: '#F59E0B',
    badgeIcon: 'crown',
  },
  {
    id: 'rainbow-prism',
    label: 'Nitro Prizma',
    ringClass:
      'ring-2 ring-[#EC4899] shadow-[0_0_16px_rgba(236,72,153,0.8)]',
    conicGradient:
      'conic-gradient(from 0deg, #EF4444, #F59E0B, #10B981, #3B82F6, #A855F7, #EC4899, #EF4444)',
    glowHex: '#EC4899',
    badgeIcon: 'prism',
  },
];

export const ANIMATED_GIFS: GifPreset[] = [
  {
    id: 'salam-wave',
    title: 'Salam!',
    category: 'Salam',
    caption: 'SALAM HAMINIZA!',
    bgClass: 'from-[#5865F2] to-[#4338CA]',
    animationClass: 'animate-gif-wave',
    emoji: '👋',
  },
  {
    id: 'gg-victory',
    title: 'GG!',
    category: 'Kod & Oyun',
    caption: 'GG · MÜKƏMMƏL!',
    bgClass: 'from-[#D97706] to-[#B45309]',
    animationClass: 'animate-gif-bounce',
    emoji: '🏆',
  },
  {
    id: 'lol-laugh',
    title: 'Hahaha!',
    category: 'Gülüş',
    caption: 'HAHAHA 😂',
    bgClass: 'from-[#EC4899] to-[#BE185D]',
    animationClass: 'animate-gif-shake',
    emoji: '😂',
  },
  {
    id: 'love-heart',
    title: 'Əla / Sevgi',
    category: 'Reaksiya',
    caption: 'SUPERDİR!',
    bgClass: 'from-[#E11D48] to-[#9F1239]',
    animationClass: 'animate-gif-beat',
    emoji: '❤️',
  },
  {
    id: 'fire-hype',
    title: 'Oddur!',
    category: 'Reaksiya',
    caption: 'ALOV KİMİ 🔥',
    bgClass: 'from-[#EA580C] to-[#9A3412]',
    animationClass: 'animate-gif-bounce',
    emoji: '🔥',
  },
  {
    id: 'code-ship',
    title: 'Kod Hazırdır',
    category: 'Kod & Oyun',
    caption: 'DEPLOY EDİLDİ 🚀',
    bgClass: 'from-[#0284C7] to-[#1D4ED8]',
    animationClass: 'animate-gif-float',
    emoji: '🚀',
  },
  {
    id: 'party-confetti',
    title: 'Təbrik!',
    category: 'Reaksiya',
    caption: 'TƏBRİKLƏR 🎉',
    bgClass: 'from-[#7C3AED] to-[#4C1D95]',
    animationClass: 'animate-gif-bounce',
    emoji: '🎉',
  },
  {
    id: 'clap-bravo',
    title: 'Bravo!',
    category: 'Salam',
    caption: 'BRAVO 👏',
    bgClass: 'from-[#059669] to-[#065F46]',
    animationClass: 'animate-gif-shake',
    emoji: '👏',
  },
  {
    id: 'think-hmm',
    title: 'Hmmm...',
    category: 'Gülüş',
    caption: 'DÜŞÜNÜRƏM...',
    bgClass: 'from-[#334155] to-[#0F172A]',
    animationClass: 'animate-gif-float',
    emoji: '🤔',
  },
  {
    id: 'coffee-break',
    title: 'Çay / Qəhvə',
    category: 'Salam',
    caption: 'ÇAY FASİLƏSİ ☕',
    bgClass: 'from-[#78350F] to-[#451A03]',
    animationClass: 'animate-gif-float',
    emoji: '☕',
  },
  {
    id: 'eyes-watch',
    title: 'Baxıram',
    category: 'Gülüş',
    caption: 'İZLƏYİRƏM 👀',
    bgClass: 'from-[#4F46E5] to-[#312E81]',
    animationClass: 'animate-gif-shake',
    emoji: '👀',
  },
  {
    id: 'game-on',
    title: 'Oyun Başlasın',
    category: 'Kod & Oyun',
    caption: 'OYUNA GİRİN 🎮',
    bgClass: 'from-[#0D9488] to-[#115E59]',
    animationClass: 'animate-gif-bounce',
    emoji: '🎮',
  },
];

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeHex(hex: string, fallback: string): string {
  return HEX_REGEX.test(hex) ? hex.toUpperCase() : fallback;
}

export function encodeCustomBannerId(config: CustomBannerConfig): string {
  const c1 = normalizeHex(config.color1, '#5865F2');
  const c2 = normalizeHex(config.color2, '#EC4899');
  const pattern = BANNER_PATTERNS.some((p) => p.id === config.pattern)
    ? config.pattern
    : 'wave';
  return `custom:${c1}:${c2}:${pattern}`;
}

export function parseCustomBannerId(bannerId?: string): CustomBannerConfig | null {
  if (!bannerId || !bannerId.startsWith('custom:')) return null;
  const parts = bannerId.split(':');
  if (parts.length !== 4) return null;
  const [, raw1, raw2, rawPattern] = parts;
  if (!HEX_REGEX.test(raw1) || !HEX_REGEX.test(raw2)) return null;
  const pattern = BANNER_PATTERNS.some((p) => p.id === rawPattern)
    ? (rawPattern as BannerPattern)
    : 'wave';
  return { color1: raw1, color2: raw2, pattern };
}

export function encodeCustomFrameId(config: CustomFrameConfig): string {
  const color = normalizeHex(config.color, '#5865F2');
  const effect = FRAME_EFFECTS.some((e) => e.id === config.effect)
    ? config.effect
    : 'spin';
  const badge = FRAME_BADGES.some((b) => b.id === config.badge)
    ? config.badge
    : 'spark';
  return `custom:${color}:${effect}:${badge}`;
}

export function parseCustomFrameId(frameId?: string): CustomFrameConfig | null {
  if (!frameId || !frameId.startsWith('custom:')) return null;
  const parts = frameId.split(':');
  if (parts.length !== 4) return null;
  const [, rawColor, rawEffect, rawBadge] = parts;
  if (!HEX_REGEX.test(rawColor)) return null;
  const effect = FRAME_EFFECTS.some((e) => e.id === rawEffect)
    ? (rawEffect as FrameEffect)
    : 'spin';
  const badge = FRAME_BADGES.some((b) => b.id === rawBadge)
    ? (rawBadge as FrameBadgeIcon)
    : 'none';
  return { color: rawColor, effect, badge };
}

export function getBannerPreset(bannerId?: string): BannerPreset {
  return DISCORD_BANNERS.find((b) => b.id === bannerId) || DISCORD_BANNERS[0];
}

export function isSnowyProfile(bannerId?: string, frameId?: string): boolean {
  return Boolean(
    bannerId?.startsWith('ny-') ||
      frameId?.startsWith('ny-snow') ||
      frameId?.startsWith('ny-frost') ||
      frameId?.startsWith('ny-santa'),
  );
}

export function getFramePreset(frameId?: string): FramePreset {
  return AVATAR_FRAMES.find((f) => f.id === frameId) || AVATAR_FRAMES[0];
}

export function getGifPreset(gifId?: string): GifPreset | null {
  if (!gifId) return null;
  return ANIMATED_GIFS.find((g) => g.id === gifId) || null;
}

export function isSafeMediaUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
