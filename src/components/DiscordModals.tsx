import { FormEvent, useState } from 'react';
import {
  Compass,
  Hash,
  Image,
  Lock,
  Palette,
  Plus,
  Snowflake,
  Sparkles,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  DiscordServer,
  ServerTagIcon,
  UserProfile,
  UserStatus,
} from '../types/discord';
import {
  AVATAR_FRAMES,
  BANNER_PATTERNS,
  DISCORD_BANNERS,
  FRAME_BADGES,
  FRAME_EFFECTS,
  NY_2026_COLLECTION_TITLE,
  type BannerPattern,
  type FrameBadgeIcon,
  type FrameEffect,
  encodeCustomBannerId,
  encodeCustomFrameId,
  isPremiumNewYearId,
  isSafeMediaUrl,
  isSnowyProfile,
  parseCustomBannerId,
  parseCustomFrameId,
} from '../utils/discordCosmetics';
import { AvatarWithFrame } from './AvatarWithFrame';
import { BannerDisplay } from './BannerDisplay';
import {
  SERVER_TAG_COLORS,
  SERVER_TAG_ICONS,
  ServerTagBadge,
  renderTagIcon,
  sanitizeServerTagText,
} from './ServerTagBadge';
import { SnowfallEffect } from './SnowfallEffect';

const NY_BANNERS = DISCORD_BANNERS.filter(
  (b) => b.premiumCollection === '2026-new-year',
);
const STANDARD_BANNERS = DISCORD_BANNERS.filter((b) => !b.premiumCollection);
const NY_FRAMES = AVATAR_FRAMES.filter(
  (f) => f.premiumCollection === '2026-new-year',
);
const STANDARD_FRAMES = AVATAR_FRAMES.filter((f) => !f.premiumCollection);

export function ServerTagEditor({
  tagText,
  tagColor,
  tagIcon,
  onChangeText,
  onChangeColor,
  onChangeIcon,
}: {
  tagText: string;
  tagColor: string;
  tagIcon: ServerTagIcon;
  onChangeText: (next: string) => void;
  onChangeColor: (next: string) => void;
  onChangeIcon: (next: ServerTagIcon) => void;
}) {
  return (
    <div className="p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DBDEE1]">
          <Tag className="w-3.5 h-3.5 text-[#5865F2]" />
          <span>Özəl Qrup Tagı (Discord Server Tag)</span>
        </span>
        {tagText ? (
          <div className="flex items-center gap-1.5">
            <ServerTagBadge
              tagText={tagText}
              tagColor={tagColor}
              tagIcon={tagIcon}
              size="sm"
            />
            <button
              type="button"
              onClick={() => onChangeText('')}
              className="text-[10px] text-[#949BA4] hover:text-[#FCA5A5] underline cursor-pointer"
            >
              Təmizlə
            </button>
          </div>
        ) : (
          <span className="text-[10px] text-[#949BA4]">Tagsız</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
        <input
          type="text"
          value={tagText}
          onChange={(e) => onChangeText(sanitizeServerTagText(e.target.value))}
          maxLength={5}
          placeholder="Məs: AZE, KOD, VIP"
          className="w-full px-3 py-1.5 text-xs font-mono uppercase bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
        />
        <div className="flex items-center gap-1.5">
          {SERVER_TAG_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => onChangeColor(c.hex)}
              title={c.label}
              className={`w-5 h-5 rounded-full ${c.swatchClass} cursor-pointer transition-transform ${
                tagColor.toLowerCase() === c.hex.toLowerCase()
                  ? 'ring-2 ring-white scale-110'
                  : 'opacity-75 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {SERVER_TAG_ICONS.map((ic) => (
          <button
            key={ic.id}
            type="button"
            onClick={() => onChangeIcon(ic.id)}
            title={ic.label}
            className={`py-1.5 px-1 rounded border flex flex-col items-center gap-0.5 text-[9px] cursor-pointer transition-colors ${
              tagIcon === ic.id
                ? 'bg-[#5865F2]/25 border-[#5865F2] text-white'
                : 'bg-[#1E1F22] border-[#1F2023] text-[#949BA4] hover:text-white'
            }`}
          >
            {renderTagIcon(ic.id, 'w-3.5 h-3.5')}
            <span className="truncate w-full text-center">{ic.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

interface CreateServerModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasNy2026Premium?: boolean;
  onCreate: (
    name: string,
    iconText: string,
    isPublic: boolean,
    bannerId: string,
    tagText: string,
    tagColor: string,
    tagIcon: ServerTagIcon,
  ) => Promise<void>;
}

export function CreateServerModal({
  isOpen,
  onClose,
  hasNy2026Premium = false,
  onCreate,
}: CreateServerModalProps) {
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [bannerId, setBannerId] = useState(
    hasNy2026Premium ? 'ny-snow-night' : 'blurple-wave',
  );
  const [tagText, setTagText] = useState('');
  const [tagColor, setTagColor] = useState('#5865F2');
  const [tagIcon, setTagIcon] = useState<ServerTagIcon>('zap');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const trimmed = name.trim();
  const safeBannerId =
    !hasNy2026Premium && isPremiumNewYearId(bannerId) ? 'blurple-wave' : bannerId;
  const iconPreview =
    trimmed
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 3) || 'QRP';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(
        trimmed,
        iconPreview,
        isPublic,
        safeBannerId,
        sanitizeServerTagText(tagText),
        tagColor,
        tagIcon,
      );
      setName('');
      setTagText('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto text-[#DBDEE1] shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1F2023] flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Yeni Server Yarat</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#5865F2] text-white font-bold text-lg flex items-center justify-center shrink-0">
              {iconPreview}
            </div>
            <p className="text-xs text-[#B5BAC1] leading-relaxed">
              Serveriniz üçün ad və banner seçin. Yaradılan kimi <code className="font-mono text-white">#umumi</code> və <code className="font-mono text-white">#kod-yardim</code> kanalları açılacaq.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="server-name" className="block text-xs font-semibold text-[#B5BAC1]">
              Server Adı
            </label>
            <input
              id="server-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={48}
              placeholder="Məs: Dostlar Məclisi"
              autoFocus
              className="w-full px-3 py-2 text-sm bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
            />
          </div>

          <div className="space-y-2.5">
            <div className="p-2.5 rounded-lg bg-gradient-to-br from-[#081226] via-[#0F172A] to-[#1E3A5F]/70 border border-[#38BDF8]/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E0F2FE]">
                  <Snowflake className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{NY_2026_COLLECTION_TITLE}</span>
                </span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    hasNy2026Premium
                      ? 'bg-[#38BDF8]/20 text-[#BAE6FD]'
                      : 'bg-black/40 text-[#949BA4]'
                  }`}
                >
                  {hasNy2026Premium ? 'ÖZƏL · Aktiv' : 'Kilidli'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {NY_BANNERS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!hasNy2026Premium}
                    onClick={() => setBannerId(b.id)}
                    className={`relative h-10 rounded-lg overflow-hidden text-[10px] font-bold text-white flex items-center justify-center ${
                      !hasNy2026Premium
                        ? 'opacity-45 cursor-not-allowed'
                        : safeBannerId === b.id
                          ? 'ring-2 ring-[#38BDF8] cursor-pointer'
                          : 'opacity-85 hover:opacity-100 cursor-pointer'
                    }`}
                  >
                    <BannerDisplay
                      bannerId={b.id}
                      alt={b.label}
                      className="absolute inset-0 w-full h-full"
                    />
                    {!hasNy2026Premium && (
                      <span className="absolute inset-0 bg-black/55 z-10 flex items-center justify-center">
                        <Lock className="w-3.5 h-3.5 text-white/90" />
                      </span>
                    )}
                    <span className="relative z-10 drop-shadow px-1 truncate">
                      {b.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-[#949BA4]">
                Standart Bannerlər
              </span>
              <div className="grid grid-cols-3 gap-2">
                {STANDARD_BANNERS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBannerId(b.id)}
                    className={`relative h-10 rounded-lg overflow-hidden text-[10px] font-bold text-white flex items-center justify-center cursor-pointer ${
                      safeBannerId === b.id
                        ? 'ring-2 ring-white'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <BannerDisplay
                      bannerId={b.id}
                      alt={b.label}
                      className="absolute inset-0 w-full h-full"
                    />
                    <span className="relative z-10 drop-shadow px-1 truncate">
                      {b.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <ServerTagEditor
            tagText={tagText}
            tagColor={tagColor}
            tagIcon={tagIcon}
            onChangeText={setTagText}
            onChangeColor={setTagColor}
            onChangeIcon={setTagIcon}
          />

          <label className="flex items-center gap-2.5 text-xs text-[#B5BAC1] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 rounded border-[#4E5058] bg-[#1E1F22] text-[#5865F2]"
            />
            <span>Açıq server (digər istifadəçilər dəvət kodu ilə qoşula bilsin)</span>
          </label>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#DBDEE1] hover:underline cursor-pointer"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              disabled={!trimmed || submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{submitting ? 'Yaradılır...' : 'Server Yarat'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


interface ExploreServersModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicServers: DiscordServer[];
  joinedServerIds: Set<string>;
  onJoinServer: (server: DiscordServer) => Promise<void>;
}

export function ExploreServersModal({
  isOpen,
  onClose,
  publicServers,
  joinedServerIds,
  onJoinServer,
}: ExploreServersModalProps) {
  const [inviteInput, setInviteInput] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleJoinByInvite = async (e: FormEvent) => {
    e.preventDefault();
    const code = inviteInput.trim().toLowerCase();
    if (!code) return;
    setErrorText(null);
    const match = publicServers.find((s) => s.inviteCode.toLowerCase() === code);
    if (!match) {
      setErrorText('Bu dəvət koduna uyğun açıq server tapılmadı.');
      return;
    }
    setJoiningId(match.id);
    try {
      await onJoinServer(match);
      setInviteInput('');
      onClose();
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-lg w-full overflow-hidden text-[#DBDEE1] shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1F2023] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#23A55A]" />
            <h2 className="text-base font-bold text-white">Serverlərə Qoşul</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleJoinByInvite} className="space-y-2">
            <label htmlFor="invite-code" className="block text-xs font-semibold text-[#B5BAC1]">
              Dəvət Kodu ilə Qoşul
            </label>
            <div className="flex gap-2">
              <input
                id="invite-code"
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Məs: sohbet-v3"
                className="flex-1 px-3 py-2 text-sm font-mono bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
              />
              <button
                type="submit"
                disabled={!inviteInput.trim()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#23A55A] hover:bg-[#1E8E4C] disabled:opacity-50 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                Qoşul
              </button>
            </div>
            {errorText && <p className="text-xs text-[#FCA5A5]">{errorText}</p>}
          </form>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#B5BAC1]">
              Açıq İcma Serverləri ({publicServers.length})
            </p>
            {publicServers.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#2B2D31] text-xs text-[#949BA4] text-center">
                Hələ açıq server yaradılmayıb. Soldakı + düyməsi ilə ilk serveri yaradın.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {publicServers.map((srv) => {
                  const joined = joinedServerIds.has(srv.id);
                  return (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#5865F2] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {srv.iconText}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-semibold text-white truncate">
                              {srv.name}
                            </p>
                            <ServerTagBadge
                              tagText={srv.tagText}
                              tagColor={srv.tagColor}
                              tagIcon={srv.tagIcon}
                              size="xs"
                            />
                          </div>
                          <p className="text-[11px] font-mono text-[#949BA4]">
                            Kod: {srv.inviteCode}
                          </p>
                        </div>
                      </div>
                      {joined ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#23A55A] shrink-0">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Üzvsünüz</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={joiningId === srv.id}
                          onClick={async () => {
                            setJoiningId(srv.id);
                            try {
                              await onJoinServer(srv);
                              onClose();
                            } finally {
                              setJoiningId(null);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md transition-colors cursor-pointer shrink-0"
                        >
                          {joiningId === srv.id ? 'Qoşulur...' : 'Qoşul'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CreateChannelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, topic: string) => Promise<void>;
}

export function CreateChannelModal({
  isOpen,
  onClose,
  onCreate,
}: CreateChannelModalProps) {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(cleaned, topic.trim());
      setName('');
      setTopic('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-md w-full overflow-hidden text-[#DBDEE1] shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1F2023] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-[#B5BAC1]" />
            <h2 className="text-base font-bold text-white">Mətn Kanalı Yarat</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="channel-name" className="block text-xs font-semibold text-[#B5BAC1]">
              Kanal Adı
            </label>
            <input
              id="channel-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={36}
              placeholder="yeni-kanal"
              autoFocus
              className="w-full px-3 py-2 text-sm bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="channel-topic" className="block text-xs font-semibold text-[#B5BAC1]">
              Mövzu (istəyə bağlı)
            </label>
            <input
              id="channel-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              maxLength={120}
              placeholder="Bu kanalda nələr müzakirə olunur?"
              className="w-full px-3 py-2 text-sm bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#DBDEE1] hover:underline cursor-pointer"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Yaradılır...' : 'Kanalı Yarat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (updates: {
    displayName: string;
    username: string;
    status: UserStatus;
    bio: string;
    bannerId: string;
    bannerUrl: string;
    frameId: string;
  }) => Promise<void>;
}

export function ProfileSettingsModal({
  isOpen,
  onClose,
  profile,
  onSave,
}: ProfileSettingsModalProps) {
  const initialCustomBanner = parseCustomBannerId(profile.bannerId);
  const initialCustomFrame = parseCustomFrameId(profile.frameId);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [status, setStatus] = useState<UserStatus>(profile.status);
  const [bio, setBio] = useState(profile.bio || '');

  const [bannerMode, setBannerMode] = useState<'preset' | 'custom'>(
    initialCustomBanner ? 'custom' : 'preset',
  );
  const [bannerId, setBannerId] = useState(
    initialCustomBanner
      ? DISCORD_BANNERS[0].id
      : profile.bannerId || DISCORD_BANNERS[0].id,
  );
  const [customBannerColor1, setCustomBannerColor1] = useState(
    initialCustomBanner?.color1 || '#5865F2',
  );
  const [customBannerColor2, setCustomBannerColor2] = useState(
    initialCustomBanner?.color2 || '#EC4899',
  );
  const [customBannerPattern, setCustomBannerPattern] = useState<BannerPattern>(
    initialCustomBanner?.pattern || 'wave',
  );
  const [bannerUrl, setBannerUrl] = useState(profile.bannerUrl || '');

  const [frameMode, setFrameMode] = useState<'preset' | 'custom'>(
    initialCustomFrame ? 'custom' : 'preset',
  );
  const [frameId, setFrameId] = useState(
    initialCustomFrame ? 'blurple-ring' : profile.frameId || 'none',
  );
  const [customFrameColor, setCustomFrameColor] = useState(
    initialCustomFrame?.color || '#5865F2',
  );
  const [customFrameEffect, setCustomFrameEffect] = useState<FrameEffect>(
    initialCustomFrame?.effect || 'spin',
  );
  const [customFrameBadge, setCustomFrameBadge] = useState<FrameBadgeIcon>(
    initialCustomFrame?.badge || 'spark',
  );

  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const hasNy2026Premium = Boolean(profile.ny2026Premium);
  const hasCustomBannerUrl = isSafeMediaUrl(bannerUrl.trim());
  const safePresetBannerId =
    !hasNy2026Premium && isPremiumNewYearId(bannerId) ? 'blurple-wave' : bannerId;
  const safePresetFrameId =
    !hasNy2026Premium && isPremiumNewYearId(frameId) ? 'blurple-ring' : frameId;

  const effectiveBannerId =
    bannerMode === 'custom'
      ? encodeCustomBannerId({
          color1: customBannerColor1,
          color2: customBannerColor2,
          pattern: customBannerPattern,
        })
      : safePresetBannerId;

  const effectiveFrameId =
    frameMode === 'custom'
      ? encodeCustomFrameId({
          color: customFrameColor,
          effect: customFrameEffect,
          badge: customFrameBadge,
        })
      : safePresetFrameId;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !username.trim() || saving) return;
    setSaving(true);
    try {
      const guardedBannerId =
        !hasNy2026Premium && isPremiumNewYearId(effectiveBannerId)
          ? 'blurple-wave'
          : effectiveBannerId;
      const guardedFrameId =
        !hasNy2026Premium && isPremiumNewYearId(effectiveFrameId)
          ? 'blurple-ring'
          : effectiveFrameId;

      await onSave({
        displayName: displayName.trim().slice(0, 40),
        username:
          username
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_.]/g, '')
            .slice(0, 32) || 'istifadeci',
        status,
        bio: bio.trim().slice(0, 160),
        bannerId: guardedBannerId,
        bannerUrl: hasCustomBannerUrl ? bannerUrl.trim().slice(0, 512) : '',
        frameId: guardedFrameId,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto text-[#DBDEE1] shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1F2023] flex items-center justify-between sticky top-0 bg-[#313338] z-10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5865F2]" />
            <h2 className="text-base font-bold text-white">
              Özəl Profil Banneri və Çərçivəsi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Live Discord Profile Preview Card */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#B5BAC1]">
                CANLI ÖNİZLƏMƏ
              </span>
              <button
                type="button"
                disabled={!hasNy2026Premium}
                onClick={() => {
                  if (!hasNy2026Premium) return;
                  setBannerMode('preset');
                  setBannerId('ny-snow-night');
                  setBannerUrl('');
                  setFrameMode('preset');
                  setFrameId('ny-snow-drift');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold rounded ${
                  hasNy2026Premium
                    ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white cursor-pointer'
                    : 'bg-[#1E1F22] text-[#949BA4] opacity-60 cursor-not-allowed'
                }`}
              >
                {!hasNy2026Premium && <Lock className="w-2.5 h-2.5" />}
                <span>Qarlı Yeni İl Dəsti</span>
              </button>
            </div>
            <div className="relative bg-[#232428] border border-[#1F2023] rounded-xl overflow-hidden shadow-lg">
              {isSnowyProfile(effectiveBannerId, effectiveFrameId) && <SnowfallEffect />}
              <div className="h-24 relative overflow-hidden">
                <BannerDisplay
                  bannerId={effectiveBannerId}
                  bannerUrl={bannerUrl}
                  alt="Banner önizləmə"
                />
              </div>
              <div className="px-4 pb-4">
                <div className="-mt-10 mb-2 flex items-end justify-between gap-2">
                  <div className="inline-block p-1 rounded-full bg-[#232428]">
                    <AvatarWithFrame
                      name={displayName || profile.displayName}
                      photoURL={profile.photoURL}
                      frameId={effectiveFrameId}
                      status={status}
                      size="lg"
                      statusBorderClass="border-[#232428]"
                    />
                  </div>
                  {hasNy2026Premium && (
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#E0F2FE] bg-[#0C4A6E] border border-[#38BDF8]/50 px-1.5 py-0.5 rounded">
                      <Snowflake className="w-2.5 h-2.5 text-[#38BDF8]" />
                      <span>2026 PREMIUM</span>
                    </span>
                  )}
                </div>
                <div className="bg-[#111214] border border-[#1F2023] rounded-lg p-3 space-y-1.5">
                  <p className="text-sm font-bold text-white truncate">
                    {displayName || profile.displayName}
                  </p>
                  <p className="text-xs font-mono text-[#949BA4] truncate">
                    @{username || profile.username}
                  </p>
                  <p className="text-xs text-[#DBDEE1] pt-1 border-t border-[#232428] line-clamp-2">
                    {bio.trim() || 'Sohbet v3 istifadəçisi.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gradient-to-br from-[#081226] via-[#0F172A] to-[#1E3A5F]/80 border border-[#38BDF8]/40 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E0F2FE]">
                  <Snowflake className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{NY_2026_COLLECTION_TITLE}</span>
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    hasNy2026Premium
                      ? 'bg-[#23A55A]/20 text-[#4ADE80]'
                      : 'bg-black/40 text-[#949BA4]'
                  }`}
                >
                  {hasNy2026Premium ? 'AKTİV' : 'KİLİDLİ'}
                </span>
              </div>
              <p className="text-[11px] text-[#BAE6FD]/85 leading-snug">
                {hasNy2026Premium
                  ? 'Aktivdir · Yeni İldə daxil olanlara özəl qarlı bannerlər və bütün qar çərçivələri hesabınıza açılıb.'
                  : 'Kilidlidir · Yalnız Yeni İl iştirakçılarına özəl kolleksiyadır.'}
              </p>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="md:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="prof-name" className="block text-xs font-semibold text-[#B5BAC1]">
                  Görünən Ad
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={40}
                  className="w-full px-3 py-2 text-sm bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-handle" className="block text-xs font-semibold text-[#B5BAC1]">
                  İstifadəçi Adı (@)
                </label>
                <input
                  id="prof-handle"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={32}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                />
              </div>
            </div>

            {/* Banner Selection (Preset + Özəl Yarat + GIF URL) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#B5BAC1]">
                  Profil Banneri
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setBannerMode('preset')}
                    className={`px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                      bannerMode === 'preset'
                        ? 'bg-[#5865F2] text-white font-semibold'
                        : 'bg-[#1E1F22] text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    Hazır Bannerlər
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBannerMode('custom');
                      setBannerUrl('');
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                      bannerMode === 'custom'
                        ? 'bg-[#5865F2] text-white font-semibold'
                        : 'bg-[#1E1F22] text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    <Palette className="w-3 h-3" />
                    <span>Özəl Banner</span>
                  </button>
                </div>
              </div>

              {bannerMode === 'preset' ? (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-gradient-to-br from-[#081226]/90 via-[#0F172A] to-[#1E3A5F]/80 border border-[#38BDF8]/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E0F2FE]">
                        <Snowflake className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>{NY_2026_COLLECTION_TITLE}</span>
                      </span>
                      <span className="text-[9px] font-mono font-bold text-[#FACC15]">
                        {hasNy2026Premium ? 'PREMIUM' : 'KİLİDLİ'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {NY_BANNERS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          disabled={!hasNy2026Premium}
                          onClick={() => {
                            setBannerId(b.id);
                            setBannerUrl('');
                          }}
                          className={`relative h-10 rounded-lg overflow-hidden text-[10px] font-bold text-white flex items-center justify-center ${
                            !hasNy2026Premium
                              ? 'opacity-45 cursor-not-allowed'
                              : safePresetBannerId === b.id && !hasCustomBannerUrl
                                ? 'ring-2 ring-[#38BDF8] cursor-pointer'
                                : 'opacity-85 hover:opacity-100 cursor-pointer'
                          }`}
                        >
                          <BannerDisplay
                            bannerId={b.id}
                            alt={b.label}
                            className="absolute inset-0 w-full h-full"
                          />
                          {!hasNy2026Premium && (
                            <span className="absolute inset-0 bg-black/55 z-10 flex items-center justify-center">
                              <Lock className="w-3.5 h-3.5 text-white/90" />
                            </span>
                          )}
                          <span className="relative z-10 drop-shadow px-1 truncate">
                            {b.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[10px] font-semibold text-[#949BA4]">
                      STANDART BANNERLƏR
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {STANDARD_BANNERS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBannerId(b.id);
                            setBannerUrl('');
                          }}
                          className={`relative h-10 rounded-lg overflow-hidden text-[10px] font-bold text-white flex items-center justify-center cursor-pointer ${
                            safePresetBannerId === b.id && !hasCustomBannerUrl
                              ? 'ring-2 ring-white'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          <BannerDisplay
                            bannerId={b.id}
                            alt={b.label}
                            className="absolute inset-0 w-full h-full"
                          />
                          <span className="relative z-10 drop-shadow px-1 truncate">
                            {b.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023] space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center justify-between gap-2 text-xs text-[#DBDEE1]">
                      <span>Başlanğıc Rəng</span>
                      <input
                        type="color"
                        value={customBannerColor1}
                        onChange={(e) => setCustomBannerColor1(e.target.value)}
                        className="w-8 h-6 rounded bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-[#DBDEE1]">
                      <span>İkinci Rəng</span>
                      <input
                        type="color"
                        value={customBannerColor2}
                        onChange={(e) => setCustomBannerColor2(e.target.value)}
                        className="w-8 h-6 rounded bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BANNER_PATTERNS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setCustomBannerPattern(p.id)}
                        className={`py-1 px-1.5 text-[10px] font-medium rounded border cursor-pointer ${
                          customBannerPattern === p.id
                            ? 'bg-[#5865F2]/25 border-[#5865F2] text-white'
                            : 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="relative pt-1">
                <Image className="w-3.5 h-3.5 text-[#949BA4] absolute left-3 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none" />
                <input
                  type="url"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  maxLength={512}
                  placeholder="Və ya GIF/Şəkil banner linki (https://...)"
                  className="w-full pl-8 pr-3 py-1.5 text-xs font-mono bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                />
              </div>
            </div>

            {/* Avatar Frame Selection (Preset + Özəl Çərçivə) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#B5BAC1]">
                  Profil Çərçivəsi (Dekorasiya)
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setFrameMode('preset')}
                    className={`px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                      frameMode === 'preset'
                        ? 'bg-[#5865F2] text-white font-semibold'
                        : 'bg-[#1E1F22] text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    Hazır Çərçivələr
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrameMode('custom')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                      frameMode === 'custom'
                        ? 'bg-[#5865F2] text-white font-semibold'
                        : 'bg-[#1E1F22] text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    <Palette className="w-3 h-3" />
                    <span>Özəl Çərçivə</span>
                  </button>
                </div>
              </div>

              {frameMode === 'preset' ? (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-gradient-to-br from-[#081226]/90 via-[#0F172A] to-[#1E3A5F]/80 border border-[#38BDF8]/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E0F2FE]">
                        <Snowflake className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>{NY_2026_COLLECTION_TITLE}</span>
                      </span>
                      <span className="text-[9px] font-mono font-bold text-[#FACC15]">
                        {hasNy2026Premium ? 'PREMIUM' : 'KİLİDLİ'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {NY_FRAMES.map((frame) => (
                        <button
                          key={frame.id}
                          type="button"
                          disabled={!hasNy2026Premium}
                          onClick={() => setFrameId(frame.id)}
                          className={`relative p-2 rounded-lg border flex flex-col items-center gap-1.5 transition-colors ${
                            !hasNy2026Premium
                              ? 'bg-[#1E1F22]/70 border-[#1F2023] text-[#949BA4] opacity-45 cursor-not-allowed'
                              : safePresetFrameId === frame.id
                                ? 'bg-[#0284C7]/25 border-[#38BDF8] text-white cursor-pointer'
                                : 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1] hover:text-white cursor-pointer'
                          }`}
                        >
                          {!hasNy2026Premium && (
                            <span className="absolute top-1.5 right-1.5 text-white/80">
                              <Lock className="w-3 h-3" />
                            </span>
                          )}
                          <AvatarWithFrame
                            name={displayName || profile.displayName}
                            photoURL={profile.photoURL}
                            frameId={frame.id}
                            size="sm"
                          />
                          <span className="text-[10px] font-medium truncate w-full text-center">
                            {frame.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[10px] font-semibold text-[#949BA4]">
                      STANDART ÇƏRÇİVƏLƏR
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {STANDARD_FRAMES.map((frame) => (
                        <button
                          key={frame.id}
                          type="button"
                          onClick={() => setFrameId(frame.id)}
                          className={`p-2 rounded-lg border flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                            safePresetFrameId === frame.id
                              ? 'bg-[#5865F2]/20 border-[#5865F2] text-white'
                              : 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1] hover:text-white'
                          }`}
                        >
                          <AvatarWithFrame
                            name={displayName || profile.displayName}
                            photoURL={profile.photoURL}
                            frameId={frame.id}
                            size="sm"
                          />
                          <span className="text-[10px] font-medium truncate w-full text-center">
                            {frame.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023] space-y-2.5">
                  <label className="flex items-center justify-between gap-2 text-xs text-[#DBDEE1]">
                    <span>Çərçivə Rəngi</span>
                    <input
                      type="color"
                      value={customFrameColor}
                      onChange={(e) => setCustomFrameColor(e.target.value)}
                      className="w-8 h-6 rounded bg-transparent cursor-pointer"
                    />
                  </label>
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-[#949BA4]">EFFEKT</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {FRAME_EFFECTS.map((ef) => (
                        <button
                          key={ef.id}
                          type="button"
                          onClick={() => setCustomFrameEffect(ef.id)}
                          className={`py-1 px-1.5 text-[10px] font-medium rounded border cursor-pointer ${
                            customFrameEffect === ef.id
                              ? 'bg-[#5865F2]/25 border-[#5865F2] text-white'
                              : 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1]'
                          }`}
                        >
                          {ef.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-[#949BA4]">NİŞAN</span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {FRAME_BADGES.map((bd) => (
                        <button
                          key={bd.id}
                          type="button"
                          onClick={() => setCustomFrameBadge(bd.id)}
                          className={`py-1 px-1 text-[10px] font-medium rounded border cursor-pointer ${
                            customFrameBadge === bd.id
                              ? 'bg-[#5865F2]/25 border-[#5865F2] text-white'
                              : 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1]'
                          }`}
                        >
                          {bd.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Status */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#B5BAC1]">Status</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'online', label: 'Onlayn', dot: 'bg-[#23A55A]' },
                    { id: 'idle', label: 'Kənarda', dot: 'bg-[#F0B232]' },
                    { id: 'dnd', label: 'Narahat etmə', dot: 'bg-[#F23F43]' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatus(opt.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                      status === opt.id
                        ? 'bg-[#5865F2]/20 border-[#5865F2] text-white'
                        : 'bg-[#1E1F22] border-[#1F2023] text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bio */}
            <div className="space-y-1">
              <label htmlFor="prof-bio" className="block text-xs font-semibold text-[#B5BAC1]">
                Haqqında
              </label>
              <textarea
                id="prof-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={160}
                placeholder="Qısa qeyd..."
                className="w-full px-3 py-2 text-sm bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2] resize-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2.5 border-t border-[#1F2023]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#DBDEE1] hover:underline cursor-pointer"
              >
                Bağla
              </button>
              <button
                type="submit"
                disabled={!displayName.trim() || !username.trim() || saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {saving ? 'Saxlanır...' : 'Yadda Saxla'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
