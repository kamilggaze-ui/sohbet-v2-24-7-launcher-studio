import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  Hash,
  Lock,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Snowflake,
  Trash2,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import type {
  DiscordServer,
  ServerChannel,
  ServerTagIcon,
  UserProfile,
  UserRole,
} from '../types/discord';
import {
  BANNER_PATTERNS,
  DISCORD_BANNERS,
  NY_2026_COLLECTION_TITLE,
  type BannerPattern,
  encodeCustomBannerId,
  isPremiumNewYearId,
  isSafeMediaUrl,
  parseCustomBannerId,
} from '../utils/discordCosmetics';
import {
  ASSIGNABLE_ROLES,
  ROLE_META,
  canAssignTargetRole,
  normalizeRole,
} from '../utils/roles';
import { AvatarWithFrame } from './AvatarWithFrame';
import { BannerDisplay } from './BannerDisplay';
import { ServerTagEditor } from './DiscordModals';
import { RoleBadge } from './RoleBadge';
import { ServerTagBadge, sanitizeServerTagText } from './ServerTagBadge';

const NY_BANNERS = DISCORD_BANNERS.filter(
  (b) => b.premiumCollection === '2026-new-year',
);
const STANDARD_BANNERS = DISCORD_BANNERS.filter((b) => !b.premiumCollection);

type SettingsTab = 'overview' | 'appearance' | 'channels' | 'members';

function sanitizeIconText(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/\s+/g, '')
    .slice(0, 4);
}

function sanitizeInviteCode(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
}

function randomInviteCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export interface ServerSettingsSavePayload {
  name: string;
  iconText: string;
  inviteCode: string;
  isPublic: boolean;
  bannerId: string;
  bannerUrl: string;
  tagText: string;
  tagColor: string;
  tagIcon: ServerTagIcon;
}

interface ServerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  server: DiscordServer;
  channels: ServerChannel[];
  members: { profile: UserProfile; role: UserRole; serverRole: UserRole }[];
  myUid: string;
  callerRole: UserRole;
  isServerOwner: boolean;
  hasNy2026Premium?: boolean;
  onSaveOverviewAndStyle: (updates: ServerSettingsSavePayload) => Promise<void>;
  onCreateChannel: (name: string, topic: string) => Promise<void>;
  onUpdateChannel: (channelId: string, name: string, topic: string) => Promise<void>;
  onDeleteChannel: (channelId: string) => Promise<void>;
  onChangeMemberRole: (targetUid: string, nextRole: UserRole) => Promise<void>;
  onKickMember: (targetUid: string) => Promise<void>;
  onDeleteServer?: () => Promise<void>;
}

export function ServerSettingsModal({
  isOpen,
  onClose,
  server,
  channels,
  members,
  myUid,
  callerRole,
  isServerOwner,
  hasNy2026Premium = false,
  onSaveOverviewAndStyle,
  onCreateChannel,
  onUpdateChannel,
  onDeleteChannel,
  onChangeMemberRole,
  onKickMember,
  onDeleteServer,
}: ServerSettingsModalProps) {
  const initialCustom = parseCustomBannerId(server.bannerId);
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    isServerOwner ? 'overview' : 'channels',
  );

  // Overview & Style fields
  const [name, setName] = useState(server.name);
  const [iconText, setIconText] = useState(server.iconText);
  const [inviteCode, setInviteCode] = useState(server.inviteCode);
  const [isPublic, setIsPublic] = useState(server.isPublic);
  const [bannerMode, setBannerMode] = useState<'preset' | 'custom'>(
    initialCustom ? 'custom' : 'preset',
  );
  const [bannerId, setBannerId] = useState(
    initialCustom
      ? 'blurple-wave'
      : server.bannerId || (hasNy2026Premium ? 'ny-snow-night' : 'blurple-wave'),
  );
  const [customColor1, setCustomColor1] = useState(initialCustom?.color1 || '#5865F2');
  const [customColor2, setCustomColor2] = useState(initialCustom?.color2 || '#EC4899');
  const [customPattern, setCustomPattern] = useState<BannerPattern>(
    initialCustom?.pattern || 'wave',
  );
  const [bannerUrl, setBannerUrl] = useState(server.bannerUrl || '');
  const [tagText, setTagText] = useState(server.tagText || '');
  const [tagColor, setTagColor] = useState(server.tagColor || '#5865F2');
  const [tagIcon, setTagIcon] = useState<ServerTagIcon>(server.tagIcon || 'zap');

  // UI feedback states
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Channel tab states
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelTopic, setNewChannelTopic] = useState('');
  const [creatingChannel, setCreatingChannel] = useState(false);
  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [editingChannelName, setEditingChannelName] = useState('');
  const [editingChannelTopic, setEditingChannelTopic] = useState('');
  const [busyChannelId, setBusyChannelId] = useState<string | null>(null);

  // Members tab states
  const [memberSearch, setMemberSearch] = useState('');
  const [busyMemberUid, setBusyMemberUid] = useState<string | null>(null);

  // Delete confirmation state
  const [confirmDeleteServer, setConfirmDeleteServer] = useState(false);
  const [deletingServer, setDeletingServer] = useState(false);

  if (!isOpen) return null;

  const hasCustomUrl = isSafeMediaUrl(bannerUrl.trim());
  const safePresetBannerId =
    !hasNy2026Premium && isPremiumNewYearId(bannerId) ? 'blurple-wave' : bannerId;
  const effectiveBannerId =
    bannerMode === 'custom'
      ? encodeCustomBannerId({
          color1: customColor1,
          color2: customColor2,
          pattern: customPattern,
        })
      : safePresetBannerId;

  const cleanIconPreview =
    sanitizeIconText(iconText) ||
    sanitizeIconText(name.split(/\s+/).map((w) => w[0] || '').join('')) ||
    'GRP';
  const cleanInvite = sanitizeInviteCode(inviteCode);
  const canDeleteServer =
    Boolean(onDeleteServer) &&
    server.ownerId === myUid &&
    server.id !== 'sohbet-v3-resmi';

  const handleSaveGeneral = async (e: FormEvent) => {
    e.preventDefault();
    if (!isServerOwner || saving) return;
    setErrorMessage(null);
    setSaveMessage(null);

    const trimmedName = name.trim().slice(0, 48);
    if (!trimmedName) {
      setErrorMessage('Qrup adı boş ola bilməz.');
      return;
    }
    if (cleanInvite.length < 4) {
      setErrorMessage('Dəvət kodu ən azı 4 simvol (hərf, rəqəm, - və ya _) olmalıdır.');
      return;
    }

    setSaving(true);
    try {
      await onSaveOverviewAndStyle({
        name: trimmedName,
        iconText: cleanIconPreview,
        inviteCode: cleanInvite,
        isPublic,
        bannerId: effectiveBannerId,
        bannerUrl: hasCustomUrl ? bannerUrl.trim().slice(0, 512) : '',
        tagText: sanitizeServerTagText(tagText),
        tagColor,
        tagIcon,
      });
      setSaveMessage('Qrup ayarları yadda saxlanıldı!');
    } catch {
      setErrorMessage('Ayarları saxlayarkən xəta baş verdi.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyInviteCode = () => {
    if (!cleanInvite) return;
    void navigator.clipboard.writeText(cleanInvite);
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  const handleCreateChannelSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newChannelName.trim();
    if (!cleaned || creatingChannel) return;
    setCreatingChannel(true);
    try {
      await onCreateChannel(cleaned, newChannelTopic.trim());
      setNewChannelName('');
      setNewChannelTopic('');
    } finally {
      setCreatingChannel(false);
    }
  };

  const handleSaveChannelEdit = async (channelId: string) => {
    const cleaned = editingChannelName.trim();
    if (!cleaned || busyChannelId) return;
    setBusyChannelId(channelId);
    try {
      await onUpdateChannel(channelId, cleaned.slice(0, 36), editingChannelTopic.trim().slice(0, 120));
      setEditingChannelId(null);
    } finally {
      setBusyChannelId(null);
    }
  };

  const handleDeleteChannelClick = async (channelId: string) => {
    if (channels.length <= 1 || busyChannelId) return;
    setBusyChannelId(channelId);
    try {
      await onDeleteChannel(channelId);
    } finally {
      setBusyChannelId(null);
    }
  };

  const handleDeleteServerConfirm = async () => {
    if (!onDeleteServer || !canDeleteServer || deletingServer) return;
    setDeletingServer(true);
    try {
      await onDeleteServer();
      onClose();
    } finally {
      setDeletingServer(false);
    }
  };

  const filteredMembers = members.filter(({ profile }) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      profile.displayName.toLowerCase().includes(q) ||
      profile.username.toLowerCase().includes(q)
    );
  });

  const navItems: { id: SettingsTab; label: string; icon: typeof Settings }[] = [
    { id: 'overview', label: 'Ümumi', icon: Settings },
    { id: 'appearance', label: 'Görünüş & Tag', icon: Palette },
    { id: 'channels', label: 'Kanallar', icon: Hash },
    { id: 'members', label: 'Üzvlər & Rollar', icon: Users },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-3xl w-full h-[88vh] max-h-[680px] flex flex-col md:flex-row overflow-hidden text-[#DBDEE1] shadow-2xl">
        {/* Left Navigation Sidebar */}
        <aside className="w-full md:w-56 bg-[#2B2D31] border-b md:border-b-0 md:border-r border-[#1F2023] flex flex-col shrink-0">
          <div className="px-4 py-3.5 border-b border-[#1F2023] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#949BA4]">
                Qrup Ayarları
              </p>
              <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  {name || server.name}
                </p>
                <ServerTagBadge
                  tagText={tagText}
                  tagColor={tagColor}
                  tagIcon={tagIcon}
                  size="xs"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="md:hidden p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible flex-1">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSaveMessage(null);
                    setErrorMessage(null);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#404249] text-white'
                      : 'text-[#B5BAC1] hover:bg-[#35373C] hover:text-[#DBDEE1]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {canDeleteServer && (
            <div className="hidden md:block p-3 border-t border-[#1F2023]">
              {!confirmDeleteServer ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteServer(true)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold text-[#F23F43] hover:bg-[#F23F43]/15 transition-colors cursor-pointer"
                >
                  <span>Qrupu Sil</span>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ) : (
                <div className="p-2.5 rounded-lg bg-[#2B1215] border border-[#F23F43]/40 space-y-2">
                  <p className="text-[11px] text-[#FCA5A5] leading-snug">
                    Qrup birdəfəlik silinsin?
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleDeleteServerConfirm()}
                      disabled={deletingServer}
                      className="flex-1 py-1 text-[11px] font-semibold bg-[#DA373C] hover:bg-[#A1282C] text-white rounded cursor-pointer"
                    >
                      {deletingServer ? 'Silinir...' : 'Bəli, Sil'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteServer(false)}
                      className="px-2 py-1 text-[11px] text-[#DBDEE1] hover:underline cursor-pointer"
                    >
                      Ləğv
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="px-6 py-3.5 border-b border-[#1F2023] flex items-center justify-between gap-3 shrink-0">
            <h2 className="text-base font-bold text-white">
              {navItems.find((t) => t.id === activeTab)?.label}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="hidden md:inline-flex p-1.5 text-[#B5BAC1] hover:text-white hover:bg-[#35373C] rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {(activeTab === 'overview' || activeTab === 'appearance') && (
              <form id="server-settings-form" onSubmit={handleSaveGeneral} className="space-y-5">
                {!isServerOwner && (
                  <div className="p-3 rounded-lg bg-[#2B2D31] border border-[#F0B232]/40 text-xs text-[#FDE68A] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#F0B232]" />
                    <span>
                      Qrupun adını, ikonunu, tagını və bannerini yalnız qrupun yaradıcısı dəyişdirə bilər. Kanallar və üzvlər bölməsindən idarəetmə edə bilərsiniz.
                    </span>
                  </div>
                )}

                {activeTab === 'overview' && (
                  <>
                    {/* Identity Preview */}
                    <div className="p-4 rounded-xl bg-[#2B2D31] border border-[#1F2023] flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-[#5865F2] text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-inner">
                        {cleanIconPreview}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-base font-bold text-white truncate">
                            {name || server.name}
                          </p>
                          <ServerTagBadge
                            tagText={tagText}
                            tagColor={tagColor}
                            tagIcon={tagIcon}
                            size="sm"
                          />
                        </div>
                        <p className="text-xs text-[#949BA4] flex items-center gap-2">
                          <span>{isPublic ? 'Açıq Kəşfiyyat' : 'Gizli / Yalnız Dəvət'}</span>
                          <span>·</span>
                          <span className="font-mono">Kod: {cleanInvite || '—'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label
                          htmlFor="srv-edit-name"
                          className="block text-xs font-semibold text-[#B5BAC1]"
                        >
                          Qrup Adı
                        </label>
                        <input
                          id="srv-edit-name"
                          type="text"
                          value={name}
                          disabled={!isServerOwner}
                          onChange={(e) => setName(e.target.value)}
                          maxLength={48}
                          className="w-full px-3 py-2 text-sm bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2] disabled:opacity-60"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="srv-edit-icon"
                          className="block text-xs font-semibold text-[#B5BAC1]"
                        >
                          Qısa İkon (1–4 hərf)
                        </label>
                        <input
                          id="srv-edit-icon"
                          type="text"
                          value={iconText}
                          disabled={!isServerOwner}
                          onChange={(e) => setIconText(sanitizeIconText(e.target.value))}
                          maxLength={4}
                          placeholder="Məs: AZE"
                          className="w-full px-3 py-2 text-sm font-bold uppercase bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2] disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="srv-edit-invite"
                        className="block text-xs font-semibold text-[#B5BAC1]"
                      >
                        Dəvət Kodu (4–24 simvol)
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="srv-edit-invite"
                          type="text"
                          value={inviteCode}
                          disabled={!isServerOwner}
                          onChange={(e) => setInviteCode(sanitizeInviteCode(e.target.value))}
                          maxLength={24}
                          placeholder="meselen-kod-2026"
                          className="flex-1 px-3 py-2 text-sm font-mono bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2] disabled:opacity-60"
                        />
                        {isServerOwner && (
                          <button
                            type="button"
                            onClick={() => setInviteCode(randomInviteCode())}
                            title="Yeni təsadüfi kod yarat"
                            className="px-3 py-2 text-xs font-semibold bg-[#2B2D31] hover:bg-[#35373C] border border-[#1F2023] text-[#DBDEE1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Yenilə</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleCopyInviteCode}
                          className="px-3 py-2 text-xs font-semibold bg-[#5865F2] hover:bg-[#4752C4] text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedInvite ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedInvite ? 'Kopyalandı' : 'Kopyala'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#2B2D31] border border-[#1F2023] flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Globe className="w-4 h-4 text-[#23A55A] mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-white">
                            Açıq Kəşfiyyat Qrupu
                          </p>
                          <p className="text-[11px] text-[#949BA4]">
                            Aktiv olduqda digər istifadəçilər &quot;Serverlərə Qoşul&quot; bölməsindən bu qrupu görüb qoşula bilər.
                          </p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isPublic}
                        disabled={!isServerOwner}
                        onChange={(e) => setIsPublic(e.target.checked)}
                        aria-label="Açıq kəşfiyyat qrupu"
                        className="h-4 w-4 rounded border-[#4E5058] bg-[#1E1F22] text-[#5865F2] cursor-pointer disabled:opacity-60"
                      />
                    </div>
                  </>
                )}

                {activeTab === 'appearance' && (
                  <>
                    {/* Live Banner + Tag Preview */}
                    <div className="h-28 rounded-xl overflow-hidden border border-[#1F2023] relative">
                      <BannerDisplay
                        bannerId={effectiveBannerId}
                        bannerUrl={bannerUrl}
                        alt="Qrup banner önizləməsi"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-white">
                          {name || server.name}
                        </p>
                        <ServerTagBadge
                          tagText={tagText}
                          tagColor={tagColor}
                          tagIcon={tagIcon}
                          size="sm"
                        />
                      </div>
                    </div>

                    <div className={isServerOwner ? '' : 'opacity-60 pointer-events-none'}>
                      <ServerTagEditor
                        tagText={tagText}
                        tagColor={tagColor}
                        tagIcon={tagIcon}
                        onChangeText={setTagText}
                        onChangeColor={setTagColor}
                        onChangeIcon={setTagIcon}
                      />
                    </div>

                    <div className={`space-y-2 ${isServerOwner ? '' : 'opacity-60 pointer-events-none'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#B5BAC1]">
                          Qrup Banneri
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
                            Hazır
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBannerMode('custom');
                              setBannerUrl('');
                            }}
                            className={`px-2 py-0.5 text-[11px] rounded cursor-pointer ${
                              bannerMode === 'custom'
                                ? 'bg-[#5865F2] text-white font-semibold'
                                : 'bg-[#1E1F22] text-[#B5BAC1] hover:text-white'
                            }`}
                          >
                            Özəl Yarat
                          </button>
                        </div>
                      </div>

                      {bannerMode === 'preset' ? (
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
                                  onClick={() => {
                                    setBannerId(b.id);
                                    setBannerUrl('');
                                  }}
                                  className={`relative h-10 rounded-lg overflow-hidden text-[10px] font-bold text-white flex items-center justify-center ${
                                    !hasNy2026Premium
                                      ? 'opacity-45 cursor-not-allowed'
                                      : safePresetBannerId === b.id && !hasCustomUrl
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
                            <span className="block text-[11px] font-semibold text-[#949BA4]">
                              Standart Bannerlər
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
                                    safePresetBannerId === b.id && !hasCustomUrl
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
                              <span>Rəng 1</span>
                              <input
                                type="color"
                                value={customColor1}
                                onChange={(e) => setCustomColor1(e.target.value)}
                                className="w-8 h-6 rounded bg-transparent cursor-pointer"
                              />
                            </label>
                            <label className="flex items-center justify-between gap-2 text-xs text-[#DBDEE1]">
                              <span>Rəng 2</span>
                              <input
                                type="color"
                                value={customColor2}
                                onChange={(e) => setCustomColor2(e.target.value)}
                                className="w-8 h-6 rounded bg-transparent cursor-pointer"
                              />
                            </label>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {BANNER_PATTERNS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setCustomPattern(p.id)}
                                className={`py-1 px-1.5 text-[10px] font-medium rounded border cursor-pointer ${
                                  customPattern === p.id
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
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="srv-banner-url"
                        className="block text-xs font-semibold text-[#B5BAC1]"
                      >
                        Xüsusi GIF / Şəkil Banner Linki (istəyə bağlı)
                      </label>
                      <input
                        id="srv-banner-url"
                        type="url"
                        value={bannerUrl}
                        disabled={!isServerOwner}
                        onChange={(e) => setBannerUrl(e.target.value)}
                        maxLength={512}
                        placeholder="https://...gif"
                        className="w-full px-3 py-2 text-xs font-mono bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2] disabled:opacity-60"
                      />
                    </div>
                  </>
                )}

                {errorMessage && (
                  <p className="text-xs text-[#FCA5A5] bg-[#2B1215] border border-[#F23F43]/40 px-3 py-2 rounded-lg">
                    {errorMessage}
                  </p>
                )}
                {saveMessage && (
                  <p className="text-xs text-[#86EFAC] bg-[#143322] border border-[#23A55A]/40 px-3 py-2 rounded-lg">
                    {saveMessage}
                  </p>
                )}
              </form>
            )}

            {activeTab === 'channels' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateChannelSubmit}
                  className="p-4 rounded-xl bg-[#2B2D31] border border-[#1F2023] space-y-3"
                >
                  <p className="text-xs font-bold text-white">Yeni Kanal Yarat</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={newChannelName}
                      onChange={(e) => setNewChannelName(e.target.value)}
                      maxLength={36}
                      placeholder="Kanal adı (məs: elanlar)"
                      className="px-3 py-2 text-xs bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                    />
                    <input
                      type="text"
                      value={newChannelTopic}
                      onChange={(e) => setNewChannelTopic(e.target.value)}
                      maxLength={120}
                      placeholder="Mövzu (istəyə bağlı)"
                      className="px-3 py-2 text-xs bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!newChannelName.trim() || creatingChannel}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{creatingChannel ? 'Yaradılır...' : 'Kanal Əlavə Et'}</span>
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B5BAC1]">
                    Mövcud Kanallar ({channels.length})
                  </p>
                  {channels.map((ch) => {
                    const isEditing = editingChannelId === ch.id;
                    const isBusy = busyChannelId === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className="p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023] space-y-2"
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={editingChannelName}
                                onChange={(e) => setEditingChannelName(e.target.value)}
                                maxLength={36}
                                className="px-2.5 py-1.5 text-xs bg-[#1E1F22] border border-[#1F2023] text-white rounded"
                              />
                              <input
                                type="text"
                                value={editingChannelTopic}
                                onChange={(e) => setEditingChannelTopic(e.target.value)}
                                maxLength={120}
                                placeholder="Mövzu"
                                className="px-2.5 py-1.5 text-xs bg-[#1E1F22] border border-[#1F2023] text-white rounded"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingChannelId(null)}
                                className="px-2.5 py-1 text-[11px] text-[#B5BAC1] hover:underline cursor-pointer"
                              >
                                Ləğv et
                              </button>
                              <button
                                type="button"
                                disabled={!editingChannelName.trim() || isBusy}
                                onClick={() => void handleSaveChannelEdit(ch.id)}
                                className="px-3 py-1 text-[11px] font-semibold bg-[#23A55A] text-white rounded cursor-pointer disabled:opacity-50"
                              >
                                Saxla
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Hash className="w-3.5 h-3.5 text-[#80848E] shrink-0" />
                                <p className="text-sm font-semibold text-white truncate">
                                  {ch.name}
                                </p>
                              </div>
                              {ch.topic && (
                                <p className="text-[11px] text-[#949BA4] truncate pl-5">
                                  {ch.topic}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingChannelId(ch.id);
                                  setEditingChannelName(ch.name);
                                  setEditingChannelTopic(ch.topic || '');
                                }}
                                title="Kanalı düzənlə"
                                className="p-1.5 text-[#B5BAC1] hover:text-white hover:bg-[#35373C] rounded cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={channels.length <= 1 || isBusy}
                                onClick={() => void handleDeleteChannelClick(ch.id)}
                                title={
                                  channels.length <= 1
                                    ? 'Ən azı 1 kanal qalmalıdır'
                                    : 'Kanalı sil'
                                }
                                className="p-1.5 text-[#B5BAC1] hover:text-[#F23F43] hover:bg-[#35373C] rounded disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'members' && (
              <div className="space-y-4">
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Üzv axtar..."
                  className="w-full px-3 py-2 text-xs bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                />

                <div className="space-y-2">
                  {filteredMembers.map(({ profile, role, serverRole }) => {
                    const isSelf = profile.uid === myUid;
                    const normalizedTarget = normalizeRole(serverRole);
                    const isCreator = profile.uid === server.ownerId;
                    const canKick =
                      !isSelf &&
                      !isCreator &&
                      normalizedTarget !== 'owner' &&
                      (isServerOwner || callerRole === 'developer' || callerRole === 'admin');
                    const isBusy = busyMemberUid === profile.uid;

                    return (
                      <div
                        key={profile.uid}
                        className="p-3 rounded-lg bg-[#2B2D31] border border-[#1F2023] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarWithFrame
                            name={profile.displayName}
                            photoURL={profile.photoURL}
                            frameId={profile.frameId}
                            status={profile.status}
                            size="sm"
                            statusBorderClass="border-[#2B2D31]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p
                                className={`text-xs font-semibold truncate ${ROLE_META[role].textClass}`}
                              >
                                {profile.displayName}
                              </p>
                              <ServerTagBadge
                                tagText={tagText}
                                tagColor={tagColor}
                                tagIcon={tagIcon}
                                size="xs"
                              />
                              <RoleBadge role={role} compact />
                            </div>
                            <p className="text-[11px] text-[#949BA4] truncate">
                              @{profile.username}
                            </p>
                          </div>
                        </div>

                        {!isSelf && !isCreator && (
                          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                            {ASSIGNABLE_ROLES.map((candidate) => {
                              const allowed = canAssignTargetRole(
                                callerRole,
                                normalizedTarget,
                                candidate,
                                false,
                              );
                              if (!allowed && normalizedTarget !== candidate) return null;
                              const active = normalizedTarget === candidate;
                              return (
                                <button
                                  key={candidate}
                                  type="button"
                                  disabled={isBusy || active || !allowed}
                                  onClick={async () => {
                                    setBusyMemberUid(profile.uid);
                                    try {
                                      await onChangeMemberRole(profile.uid, candidate);
                                    } finally {
                                      setBusyMemberUid(null);
                                    }
                                  }}
                                  className={`px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer disabled:cursor-default ${
                                    active
                                      ? ROLE_META[candidate].badgeClass
                                      : 'bg-[#1E1F22] border-[#3F4147] text-[#B5BAC1] hover:text-white'
                                  }`}
                                >
                                  {ROLE_META[candidate].label}
                                </button>
                              );
                            })}
                            {canKick && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyMemberUid(profile.uid);
                                  try {
                                    await onKickMember(profile.uid);
                                  } finally {
                                    setBusyMemberUid(null);
                                  }
                                }}
                                title="Qrupdan çıxar"
                                className="p-1.5 text-[#B5BAC1] hover:text-[#F23F43] hover:bg-[#35373C] rounded cursor-pointer"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer for Overview & Appearance */}
          {(activeTab === 'overview' || activeTab === 'appearance') && (
            <div className="px-6 py-3.5 border-t border-[#1F2023] bg-[#2B2D31] flex items-center justify-between gap-3 shrink-0">
              {canDeleteServer ? (
                <div className="md:hidden flex items-center gap-2">
                  {!confirmDeleteServer ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteServer(true)}
                      className="text-xs font-semibold text-[#F23F43] hover:underline cursor-pointer"
                    >
                      Qrupu Sil
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDeleteServerConfirm()}
                        disabled={deletingServer}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-[#DA373C] text-white rounded cursor-pointer"
                      >
                        {deletingServer ? 'Silinir...' : 'Bəli, Sil'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteServer(false)}
                        className="text-[11px] text-[#DBDEE1] hover:underline cursor-pointer"
                      >
                        Ləğv
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <span className="text-[11px] text-[#949BA4]">
                  {isServerOwner ? 'Qrup sahibi olaraq bütün ayarları dəyişə bilərsiniz.' : ''}
                </span>
              )}
              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-[#DBDEE1] hover:underline cursor-pointer"
                >
                  Bağla
                </button>
                {isServerOwner && (
                  <button
                    type="submit"
                    form="server-settings-form"
                    disabled={!name.trim() || saving}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#23A55A] hover:bg-[#1E8E4C] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    {saving ? 'Saxlanır...' : 'Yadda Saxla'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
