import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  Ban,
  Check,
  Compass,
  Copy,
  Download,
  Hash,
  HeadphoneOff,
  Headphones,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Pencil,
  PhoneOff,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Smile,
  SmilePlus,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { AvatarWithFrame } from './components/AvatarWithFrame';
import { BannerDisplay } from './components/BannerDisplay';
import {
  CreateChannelModal,
  CreateServerModal,
  ExploreServersModal,
  ProfileSettingsModal,
} from './components/DiscordModals';
import { GifMessageCard } from './components/GifMessageCard';
import { GifPicker } from './components/GifPicker';
import { LauncherModal } from './components/LauncherModal';
import { LoginScreen } from './components/LoginScreen';
import { RoleBadge } from './components/RoleBadge';
import { RoleManagerModal } from './components/RoleManagerModal';
import {
  ServerSettingsModal,
  type ServerSettingsSavePayload,
} from './components/ServerSettingsModal';
import {
  ServerTagBadge,
  sanitizeServerTagText,
} from './components/ServerTagBadge';
import { UserProfilePopover } from './components/UserProfilePopover';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import { useAutoUpdate } from './hooks/useAutoUpdate';
import type {
  ChannelMessage,
  DiscordServer,
  DmMessage,
  DmThread,
  ServerChannel,
  ServerMember,
  ServerTagIcon,
  UserProfile,
  UserRole,
  UserStatus,
  VoiceMember,
} from './types/discord';
import {
  REACTION_DEFS,
  isNewYear2026EventActive,
} from './utils/discordCosmetics';
import {
  ROLE_META,
  canAssignTargetRole,
  canManageRoles,
  isBootstrapOwnerEmail,
  normalizeRole,
  resolveEffectiveRole,
} from './utils/roles';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '🚀', '👏'];
const VOICE_CHANNELS = [
  { id: 'ses-sohbet', name: 'Söhbət Otağı' },
  { id: 'ses-oyun', name: 'Oyun & Musiqi' },
];

function makeSafeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeSlug(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/ə/g, 'e')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `kanal-${Date.now().toString().slice(-4)}`;
}

function makeInviteCode(): string {
  return `sv3-${Math.random().toString(36).slice(2, 7)}`;
}

function formatTimestamp(ts?: Timestamp): string {
  if (!ts) return 'İndi';
  const date = ts.toDate();
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const time = date.toLocaleTimeString('az-AZ', {
    hour: '2-digit',
    minute: '2-digit',
  });
  if (sameDay) return `Bu gün ${time}`;
  return `${date.toLocaleDateString('az-AZ', { day: '2-digit', month: '2-digit' })} ${time}`;
}

export default function App() {
  useAutoUpdate(4000);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  const [publicServers, setPublicServers] = useState<DiscordServer[]>([]);
  const [ownedServers, setOwnedServers] = useState<DiscordServer[]>([]);
  const [joinedServerIds, setJoinedServerIds] = useState<Set<string>>(new Set());
  const [bannedServerIds, setBannedServerIds] = useState<Set<string>>(new Set());

  const [mode, setMode] = useState<'server' | 'dm'>('server');
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [channels, setChannels] = useState<ServerChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [members, setMembers] = useState<ServerMember[]>([]);
  const [voiceMembers, setVoiceMembers] = useState<VoiceMember[]>([]);
  const [channelMessages, setChannelMessages] = useState<ChannelMessage[]>([]);

  const [dmThreads, setDmThreads] = useState<DmThread[]>([]);
  const [activeDmThreadId, setActiveDmThreadId] = useState<string | null>(null);
  const [dmMessages, setDmMessages] = useState<DmMessage[]>([]);

  const [composerText, setComposerText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChannelMessage | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [reactionMenuMsgId, setReactionMenuMsgId] = useState<string | null>(null);
  const [showPinnedDrawer, setShowPinnedDrawer] = useState(false);

  const [showMembersPane, setShowMembersPane] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [inspectedUser, setInspectedUser] = useState<{
    profile: UserProfile;
    role?: UserRole;
  } | null>(null);

  const [showCreateServer, setShowCreateServer] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [showExploreServers, setShowExploreServers] = useState(false);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showLauncherModal, setShowLauncherModal] = useState(false);
  const [showRoleManager, setShowRoleManager] = useState(false);

  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // 1. Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setMyProfile(null);
        setAllUsers([]);
        setPublicServers([]);
        setOwnedServers([]);
        setJoinedServerIds(new Set());
        setBannedServerIds(new Set());
        setChannels([]);
        setChannelMessages([]);
        setMembers([]);
        setVoiceMembers([]);
        setDmThreads([]);
        setDmMessages([]);
        setActiveServerId(null);
        setActiveChannelId(null);
        setActiveDmThreadId(null);
      }
    });
    return unsubscribe;
  }, []);

  // 2. Bootstrap & subscribe to own UserProfile + Private Info
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    const profileRef = doc(db, 'users', uid);

    async function ensureUserDocs() {
      try {
        const isBootstrapOwner = isBootstrapOwnerEmail(user?.email);
        const nyEligible = isNewYear2026EventActive();
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          const baseName =
            user?.displayName?.trim().slice(0, 40) ||
            user?.email?.split('@')[0]?.slice(0, 40) ||
            'İstifadəçi';
          const baseHandle =
            (user?.email?.split('@')[0] || 'istifadeci')
              .toLowerCase()
              .replace(/[^a-z0-9_.]/g, '')
              .slice(0, 24) || 'istifadeci';

          const profilePayload: Record<string, unknown> = {
            uid,
            displayName: baseName,
            username: `${baseHandle}_${uid.slice(0, 4).toLowerCase()}`,
            status: 'online',
            bannerId: nyEligible ? 'ny-snow-night' : 'blurple-wave',
            frameId: nyEligible ? 'ny-snow-drift' : 'blurple-ring',
            ny2026Premium: nyEligible,
            role: isBootstrapOwner ? 'owner' : 'member',
            isPublicProfile: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (user?.photoURL && user.photoURL.length <= 512) {
            profilePayload.photoURL = user.photoURL;
          }
          await setDoc(profileRef, profilePayload);

          if (user?.email) {
            await setDoc(doc(db, 'users', uid, 'private', 'info'), {
              uid,
              email: user.email,
              createdAt: serverTimestamp(),
            });
          }

          const defaultServerId = 'sohbet-v3-resmi';
          const defaultServerRef = doc(db, 'servers', defaultServerId);
          const defaultServerSnap = await getDoc(defaultServerRef);
          if (!defaultServerSnap.exists()) {
            await setDoc(defaultServerRef, {
              id: defaultServerId,
              name: 'Sohbet v3',
              iconText: 'SV3',
              inviteCode: 'sohbet-v3',
              bannerId: nyEligible ? 'ny-snow-night' : 'blurple-wave',
              isPublic: true,
              ownerId: uid,
              createdAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'servers', defaultServerId, 'members', uid), {
              uid,
              serverId: defaultServerId,
              role: 'owner',
              joinedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'servers', defaultServerId, 'channels', 'umumi'), {
              id: 'umumi',
              serverId: defaultServerId,
              name: 'umumi',
              topic: 'Sohbet v3 əsas söhbət kanalı',
              createdBy: uid,
              createdAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'servers', defaultServerId, 'channels', 'kod-yardim'), {
              id: 'kod-yardim',
              serverId: defaultServerId,
              name: 'kod-yardim',
              topic: 'Kod müzakirələri və yeniliklər',
              createdBy: uid,
              createdAt: serverTimestamp(),
            });
          } else {
            const memberRef = doc(db, 'servers', defaultServerId, 'members', uid);
            const memberSnap = await getDoc(memberRef);
            if (!memberSnap.exists()) {
              await setDoc(memberRef, {
                uid,
                serverId: defaultServerId,
                role: isBootstrapOwner ? 'owner' : 'member',
                joinedAt: serverTimestamp(),
              });
            }
          }
          setActiveServerId(defaultServerId);
        } else {
          const existingData = snap.data() as Partial<UserProfile>;
          const isCurrentlyBanned = existingData.role === 'banned' && !isBootstrapOwner;
          const needsUnlock = !existingData.ny2026Premium && nyEligible;
          const needsRoleSync =
            (isBootstrapOwner && existingData.role !== 'owner') || !existingData.role;

          if (
            !isCurrentlyBanned &&
            (!existingData.isPublicProfile ||
              existingData.status === 'offline' ||
              needsUnlock ||
              needsRoleSync)
          ) {
            const updates: Record<string, unknown> = {
              status: 'online',
              isPublicProfile: true,
              updatedAt: serverTimestamp(),
            };
            if (needsUnlock) {
              updates.ny2026Premium = true;
            }
            if (isBootstrapOwner) {
              updates.role = 'owner';
            } else if (!existingData.role) {
              updates.role = 'member';
            }
            await updateDoc(profileRef, updates);
          }

          if (isBootstrapOwner) {
            const officialServerId = 'sohbet-v3-resmi';
            const officialServerRef = doc(db, 'servers', officialServerId);
            const officialServerSnap = await getDoc(officialServerRef);
            if (officialServerSnap.exists()) {
              const officialMemberRef = doc(
                db,
                'servers',
                officialServerId,
                'members',
                uid,
              );
              const officialMemberSnap = await getDoc(officialMemberRef);
              if (!officialMemberSnap.exists()) {
                await setDoc(officialMemberRef, {
                  uid,
                  serverId: officialServerId,
                  role: 'owner',
                  joinedAt: serverTimestamp(),
                });
              } else if (officialMemberSnap.data()?.role !== 'owner') {
                await updateDoc(officialMemberRef, { role: 'owner' });
              }
            }
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }
    }

    void ensureUserDocs();

    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          setMyProfile(snap.data() as UserProfile);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`),
    );

    return unsubProfile;
  }, [authReady, user]);

  const myGlobalRole: UserRole = useMemo(() => {
    if (isBootstrapOwnerEmail(user?.email)) return 'owner';
    return normalizeRole(myProfile?.role);
  }, [user, myProfile]);

  const isBannedGlobally = myGlobalRole === 'banned';

  // 3. Subscribe to public users directory
  useEffect(() => {
    if (!authReady || !user || isBannedGlobally) {
      setAllUsers([]);
      return;
    }
    const q = query(
      collection(db, 'users'),
      where('isPublicProfile', '==', true),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as UserProfile)
          .sort((a, b) => a.displayName.localeCompare(b.displayName));
        setAllUsers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users'),
    );
    return unsub;
  }, [authReady, user, isBannedGlobally]);

  // 4. Subscribe to public servers & user-owned servers
  useEffect(() => {
    if (!authReady || !user || isBannedGlobally) {
      setPublicServers([]);
      setOwnedServers([]);
      return;
    }
    const qPublic = query(
      collection(db, 'servers'),
      where('isPublic', '==', true),
      limit(40),
    );
    const qOwned = query(
      collection(db, 'servers'),
      where('ownerId', '==', user.uid),
      limit(40),
    );

    const unsubPublic = onSnapshot(
      qPublic,
      (snap) => {
        setPublicServers(snap.docs.map((d) => d.data() as DiscordServer));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'servers'),
    );

    const unsubOwned = onSnapshot(
      qOwned,
      (snap) => {
        setOwnedServers(snap.docs.map((d) => d.data() as DiscordServer));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'servers'),
    );

    return () => {
      unsubPublic();
      unsubOwned();
    };
  }, [authReady, user, isBannedGlobally]);

  const allKnownServers = useMemo(() => {
    const map = new Map<string, DiscordServer>();
    for (const s of publicServers) map.set(s.id, s);
    for (const s of ownedServers) map.set(s.id, s);
    return Array.from(map.values());
  }, [publicServers, ownedServers]);

  // Verify membership for known servers
  useEffect(() => {
    if (!authReady || !user || isBannedGlobally || allKnownServers.length === 0) {
      setJoinedServerIds(new Set());
      setBannedServerIds(new Set());
      return;
    }
    let cancelled = false;
    const uid = user.uid;

    async function checkMemberships() {
      const results = await Promise.all(
        allKnownServers.map(async (srv) => {
          try {
            const snap = await getDoc(doc(db, 'servers', srv.id, 'members', uid));
            if (!snap.exists()) return null;
            return {
              id: srv.id,
              banned: snap.data()?.role === 'banned',
            };
          } catch {
            return null;
          }
        }),
      );
      if (cancelled) return;
      const next = new Set<string>();
      const bannedNext = new Set<string>();
      for (const item of results) {
        if (item) {
          next.add(item.id);
          if (item.banned) bannedNext.add(item.id);
        }
      }
      setJoinedServerIds(next);
      setBannedServerIds(bannedNext);
      setActiveServerId((prev) => {
        if (prev && next.has(prev)) return prev;
        return Array.from(next)[0] || null;
      });
    }

    void checkMemberships();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isBannedGlobally, allKnownServers]);

  const joinedServers = useMemo(
    () => allKnownServers.filter((s) => joinedServerIds.has(s.id)),
    [allKnownServers, joinedServerIds],
  );

  const activeServer = useMemo(
    () => joinedServers.find((s) => s.id === activeServerId) || null,
    [joinedServers, activeServerId],
  );

  // 5. Subscribe to channels, members & voiceMembers of activeServerId
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      isBannedGlobally ||
      !activeServerId ||
      !joinedServerIds.has(activeServerId) ||
      bannedServerIds.has(activeServerId)
    ) {
      setChannels([]);
      setMembers([]);
      setVoiceMembers([]);
      setActiveChannelId(null);
      return;
    }

    const chQuery = query(
      collection(db, 'servers', activeServerId, 'channels'),
      orderBy('createdAt', 'asc'),
      limit(50),
    );
    const memQuery = query(
      collection(db, 'servers', activeServerId, 'members'),
      limit(100),
    );
    const voiceQuery = query(
      collection(db, 'servers', activeServerId, 'voiceMembers'),
      limit(50),
    );

    const unsubChannels = onSnapshot(
      chQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ServerChannel);
        setChannels(list);
        setActiveChannelId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id || null;
        });
      },
      (error) =>
        handleFirestoreError(
          error,
          OperationType.LIST,
          `servers/${activeServerId}/channels`,
        ),
    );

    const unsubMembers = onSnapshot(
      memQuery,
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as ServerMember));
      },
      (error) =>
        handleFirestoreError(
          error,
          OperationType.LIST,
          `servers/${activeServerId}/members`,
        ),
    );

    const unsubVoice = onSnapshot(
      voiceQuery,
      (snap) => {
        setVoiceMembers(snap.docs.map((d) => d.data() as VoiceMember));
      },
      (error) =>
        handleFirestoreError(
          error,
          OperationType.LIST,
          `servers/${activeServerId}/voiceMembers`,
        ),
    );

    return () => {
      unsubChannels();
      unsubMembers();
      unsubVoice();
    };
  }, [authReady, user, isBannedGlobally, activeServerId, joinedServerIds, bannedServerIds]);

  // 6. Subscribe to channel messages
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      isBannedGlobally ||
      mode !== 'server' ||
      !activeServerId ||
      !activeChannelId ||
      !joinedServerIds.has(activeServerId) ||
      bannedServerIds.has(activeServerId)
    ) {
      setChannelMessages([]);
      return;
    }

    const msgPath = `servers/${activeServerId}/channels/${activeChannelId}/messages`;
    const msgQuery = query(
      collection(db, 'servers', activeServerId, 'channels', activeChannelId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100),
    );

    const unsub = onSnapshot(
      msgQuery,
      (snap) => {
        setChannelMessages(snap.docs.map((d) => d.data() as ChannelMessage));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, msgPath),
    );

    return unsub;
  }, [authReady, user, isBannedGlobally, mode, activeServerId, activeChannelId, joinedServerIds, bannedServerIds]);

  // 7. Subscribe to DM threads
  useEffect(() => {
    if (!authReady || !user || isBannedGlobally) {
      setDmThreads([]);
      return;
    }
    const dmQuery = query(
      collection(db, 'dmThreads'),
      where('participantIds', 'array-contains', user.uid),
      limit(50),
    );
    const unsub = onSnapshot(
      dmQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DmThread);
        list.sort((a, b) => {
          const at = a.lastMessageAt?.toMillis() || 0;
          const bt = b.lastMessageAt?.toMillis() || 0;
          return bt - at;
        });
        setDmThreads(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'dmThreads'),
    );
    return unsub;
  }, [authReady, user, isBannedGlobally]);

  // 8. Subscribe to active DM thread messages
  useEffect(() => {
    if (!authReady || !user || isBannedGlobally || mode !== 'dm' || !activeDmThreadId) {
      setDmMessages([]);
      return;
    }

    const dmMsgPath = `dmThreads/${activeDmThreadId}/messages`;
    const q = query(
      collection(db, 'dmThreads', activeDmThreadId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setDmMessages(snap.docs.map((d) => d.data() as DmMessage));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, dmMsgPath),
    );
    return unsub;
  }, [authReady, user, isBannedGlobally, mode, activeDmThreadId]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [channelMessages.length, dmMessages.length, activeChannelId, activeDmThreadId, mode]);

  const userById = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const u of allUsers) map.set(u.uid, u);
    if (myProfile) map.set(myProfile.uid, myProfile);
    return map;
  }, [allUsers, myProfile]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) || null,
    [channels, activeChannelId],
  );

  const activeDmThread = useMemo(
    () => dmThreads.find((t) => t.id === activeDmThreadId) || null,
    [dmThreads, activeDmThreadId],
  );

  const activeDmPeer = useMemo(() => {
    if (!activeDmThread || !user) return null;
    const otherId = activeDmThread.participantIds.find((id) => id !== user.uid);
    return otherId ? userById.get(otherId) || null : null;
  }, [activeDmThread, user, userById]);

  const myVoiceState = useMemo(
    () => voiceMembers.find((v) => v.uid === user?.uid) || null,
    [voiceMembers, user],
  );

  const pinnedMessages = useMemo(
    () => channelMessages.filter((m) => m.isPinned),
    [channelMessages],
  );

  const filteredChannelMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return channelMessages;
    return channelMessages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) || m.authorName.toLowerCase().includes(q),
    );
  }, [channelMessages, searchQuery]);

  const filteredDmMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dmMessages;
    return dmMessages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) || m.authorName.toLowerCase().includes(q),
    );
  }, [dmMessages, searchQuery]);

  const myServerMemberRole: UserRole | undefined = useMemo(() => {
    if (!user) return undefined;
    const found = members.find((m) => m.uid === user.uid);
    return found ? normalizeRole(found.role) : undefined;
  }, [members, user]);

  const isBannedInActiveServer =
    myServerMemberRole === 'banned' ||
    (activeServerId ? bannedServerIds.has(activeServerId) : false) ||
    isBannedGlobally;

  const myEffectiveRole: UserRole = useMemo(() => {
    if (isBannedGlobally || myServerMemberRole === 'banned') return 'banned';
    if (activeServer && user && activeServer.ownerId === user.uid) {
      return resolveEffectiveRole(myGlobalRole, 'owner');
    }
    return resolveEffectiveRole(myGlobalRole, myServerMemberRole);
  }, [isBannedGlobally, myServerMemberRole, activeServer, user, myGlobalRole]);

  const isModeratorInActiveServer =
    !isBannedInActiveServer && canManageRoles(myEffectiveRole);

  const serverRoleByUid = useMemo(() => {
    const map = new Map<string, UserRole>();
    for (const m of members) {
      map.set(m.uid, normalizeRole(m.role));
    }
    if (activeServer) {
      map.set(activeServer.ownerId, 'owner');
    }
    return map;
  }, [members, activeServer]);

  const isOwnerOfActiveServer = Boolean(
    activeServer &&
      user &&
      (activeServer.ownerId === user.uid ||
        (activeServer.id === 'sohbet-v3-resmi' &&
          isBootstrapOwnerEmail(user.email))),
  );

  const canOpenServerSettings = Boolean(
    activeServer && (isOwnerOfActiveServer || isModeratorInActiveServer),
  );

  const memberProfiles = useMemo(() => {
    return members.map((m) => {
      const prof = userById.get(m.uid) || {
        uid: m.uid,
        displayName: 'İstifadəçi',
        username: m.uid.slice(0, 8),
        status: 'offline' as UserStatus,
      };
      const serverRole: UserRole =
        activeServer && activeServer.ownerId === m.uid
          ? 'owner'
          : normalizeRole(m.role);
      const effectiveRole = resolveEffectiveRole(prof.role, serverRole);
      return {
        member: m,
        profile: prof,
        role: effectiveRole,
        serverRole,
      };
    });
  }, [members, userById, activeServer]);

  const ownerMembers = memberProfiles.filter((item) => item.role === 'owner');
  const developerMembers = memberProfiles.filter(
    (item) => item.role === 'developer',
  );
  const adminMembers = memberProfiles.filter((item) => item.role === 'admin');
  const regularMembers = memberProfiles.filter((item) => item.role === 'member');
  const bannedMembers = memberProfiles.filter((item) => item.role === 'banned');

  // Actions
  const handleChangeUserRole = async (targetUid: string, nextRole: UserRole) => {
    if (!user || targetUid === user.uid) return;
    const targetProfile = userById.get(targetUid);
    const targetCurrentRole = resolveEffectiveRole(
      targetProfile?.role,
      serverRoleByUid.get(targetUid),
    );
    if (!canAssignTargetRole(myEffectiveRole, targetCurrentRole, nextRole, false)) {
      return;
    }

    try {
      await updateDoc(doc(db, 'users', targetUid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });

      if (activeServerId && members.some((m) => m.uid === targetUid)) {
        try {
          await updateDoc(doc(db, 'servers', activeServerId, 'members', targetUid), {
            role: nextRole,
          });
        } catch {
          // Ignore server-level sync failure if caller lacks server-local rank
        }
      }

      setInspectedUser((prev) =>
        prev && prev.profile.uid === targetUid
          ? {
              profile: { ...prev.profile, role: nextRole },
              role: nextRole,
            }
          : prev,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
      throw error;
    }
  };
  const handleCreateServer = async (
    name: string,
    iconText: string,
    isPublic: boolean,
    bannerId: string,
    tagText: string,
    tagColor: string,
    tagIcon: ServerTagIcon,
  ) => {
    if (!user) return;
    const serverId = makeSafeId('srv');
    const inviteCode = makeInviteCode();
    const cleanedTag = sanitizeServerTagText(tagText);
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(tagColor) ? tagColor : '#5865F2';

    try {
      await setDoc(doc(db, 'servers', serverId), {
        id: serverId,
        name: name.slice(0, 48),
        iconText,
        inviteCode,
        bannerId,
        tagText: cleanedTag,
        tagColor: safeColor,
        tagIcon,
        isPublic,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'servers', serverId, 'members', user.uid), {
        uid: user.uid,
        serverId,
        role: 'owner',
        joinedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'servers', serverId, 'channels', 'umumi'), {
        id: 'umumi',
        serverId,
        name: 'umumi',
        topic: 'Ümumi söhbət kanalı',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'servers', serverId, 'channels', 'kod-yardim'), {
        id: 'kod-yardim',
        serverId,
        name: 'kod-yardim',
        topic: 'Kod müzakirələri və yeniliklər',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });

      setJoinedServerIds((prev) => new Set(prev).add(serverId));
      setMode('server');
      setActiveServerId(serverId);
      setActiveChannelId('umumi');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `servers/${serverId}`);
    }
  };

  const handleSaveServerSettings = async (updates: ServerSettingsSavePayload) => {
    if (!activeServer) return;
    const cleanedTag = sanitizeServerTagText(updates.tagText);
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(updates.tagColor)
      ? updates.tagColor
      : '#5865F2';
    try {
      await updateDoc(doc(db, 'servers', activeServer.id), {
        name: updates.name,
        iconText: updates.iconText.slice(0, 4),
        inviteCode: updates.inviteCode,
        isPublic: updates.isPublic,
        bannerId: updates.bannerId,
        bannerUrl: updates.bannerUrl,
        tagText: cleanedTag,
        tagColor: safeColor,
        tagIcon: updates.tagIcon,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `servers/${activeServer.id}`);
      throw error;
    }
  };

  const handleUpdateChannel = async (
    channelId: string,
    name: string,
    topic: string,
  ) => {
    if (!activeServerId) return;
    const channelPath = `servers/${activeServerId}/channels/${channelId}`;
    try {
      await updateDoc(doc(db, 'servers', activeServerId, 'channels', channelId), {
        name: makeSlug(name).slice(0, 36) || channelId,
        topic: topic.slice(0, 120),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, channelPath);
    }
  };

  const handleDeleteChannel = async (channelId: string) => {
    if (!activeServerId || channels.length <= 1) return;
    const channelPath = `servers/${activeServerId}/channels/${channelId}`;
    try {
      await deleteDoc(doc(db, 'servers', activeServerId, 'channels', channelId));
      if (activeChannelId === channelId) {
        const next = channels.find((c) => c.id !== channelId);
        setActiveChannelId(next?.id || null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, channelPath);
    }
  };

  const handleChangeServerMemberRole = async (
    targetUid: string,
    nextRole: UserRole,
  ) => {
    if (!user || !activeServerId || targetUid === user.uid) return;
    const targetCurrentRole = serverRoleByUid.get(targetUid) || 'member';
    if (!canAssignTargetRole(myEffectiveRole, targetCurrentRole, nextRole, false)) {
      return;
    }
    const memberPath = `servers/${activeServerId}/members/${targetUid}`;
    try {
      await updateDoc(doc(db, 'servers', activeServerId, 'members', targetUid), {
        role: nextRole,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, memberPath);
    }
  };

  const handleKickMember = async (targetUid: string) => {
    if (!user || !activeServerId || targetUid === user.uid) return;
    if (activeServer?.ownerId === targetUid) return;
    const memberPath = `servers/${activeServerId}/members/${targetUid}`;
    try {
      await deleteDoc(doc(db, 'servers', activeServerId, 'members', targetUid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, memberPath);
    }
  };

  const handleDeleteServer = async () => {
    if (!user || !activeServer) return;
    if (activeServer.ownerId !== user.uid || activeServer.id === 'sohbet-v3-resmi') {
      return;
    }
    const deletedId = activeServer.id;
    try {
      await deleteDoc(doc(db, 'servers', deletedId));
      const remaining = joinedServers.filter((s) => s.id !== deletedId);
      setJoinedServerIds((prev) => {
        const next = new Set(prev);
        next.delete(deletedId);
        return next;
      });
      if (remaining.length > 0) {
        setActiveServerId(remaining[0].id);
      } else {
        setActiveServerId(null);
        setMode('dm');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `servers/${deletedId}`);
    }
  };

  const handleJoinServer = async (srv: DiscordServer) => {
    if (!user) return;
    const memberPath = `servers/${srv.id}/members/${user.uid}`;
    try {
      await setDoc(doc(db, 'servers', srv.id, 'members', user.uid), {
        uid: user.uid,
        serverId: srv.id,
        role: srv.ownerId === user.uid ? 'owner' : 'member',
        joinedAt: serverTimestamp(),
      });
      setJoinedServerIds((prev) => new Set(prev).add(srv.id));
      setMode('server');
      setActiveServerId(srv.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, memberPath);
    }
  };

  const handleCreateChannel = async (name: string, topic: string) => {
    if (!user || !activeServerId) return;
    const channelId = makeSlug(name).slice(0, 36);
    const channelPath = `servers/${activeServerId}/channels/${channelId}`;
    try {
      const payload: Record<string, unknown> = {
        id: channelId,
        serverId: activeServerId,
        name: channelId,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      };
      if (topic) payload.topic = topic.slice(0, 120);
      await setDoc(doc(db, 'servers', activeServerId, 'channels', channelId), payload);
      setActiveChannelId(channelId);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, channelPath);
    }
  };

  const handleJoinVoiceChannel = async (channelId: string) => {
    if (!user || !activeServerId) return;
    const voiceRef = doc(db, 'servers', activeServerId, 'voiceMembers', user.uid);
    try {
      if (myVoiceState) {
        await updateDoc(voiceRef, { channelId });
      } else {
        await setDoc(voiceRef, {
          uid: user.uid,
          serverId: activeServerId,
          channelId,
          muted: false,
          deafened: false,
          joinedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `servers/${activeServerId}/voiceMembers/${user.uid}`,
      );
    }
  };

  const handleToggleVoiceMute = async () => {
    if (!user || !activeServerId || !myVoiceState) return;
    try {
      await updateDoc(doc(db, 'servers', activeServerId, 'voiceMembers', user.uid), {
        muted: !myVoiceState.muted,
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `servers/${activeServerId}/voiceMembers/${user.uid}`,
      );
    }
  };

  const handleToggleVoiceDeafen = async () => {
    if (!user || !activeServerId || !myVoiceState) return;
    const nextDeafened = !myVoiceState.deafened;
    try {
      await updateDoc(doc(db, 'servers', activeServerId, 'voiceMembers', user.uid), {
        deafened: nextDeafened,
        muted: nextDeafened ? true : myVoiceState.muted,
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `servers/${activeServerId}/voiceMembers/${user.uid}`,
      );
    }
  };

  const handleLeaveVoice = async () => {
    if (!user || !activeServerId || !myVoiceState) return;
    try {
      await deleteDoc(doc(db, 'servers', activeServerId, 'voiceMembers', user.uid));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `servers/${activeServerId}/voiceMembers/${user.uid}`,
      );
    }
  };

  const handleStartDm = async (targetUid: string) => {
    if (!user || targetUid === user.uid) return;
    const pair = [user.uid, targetUid].sort();
    const threadId = `${pair[0]}_${pair[1]}`;
    try {
      const ref = doc(db, 'dmThreads', threadId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: threadId,
          participantIds: pair,
          createdAt: serverTimestamp(),
          lastMessageAt: serverTimestamp(),
        });
      }
      setMode('dm');
      setActiveDmThreadId(threadId);
      setMobileNavOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `dmThreads/${threadId}`);
    }
  };

  const handleSendMessage = async (media?: { gifId?: string; mediaUrl?: string }) => {
    if (!user || !myProfile) return;
    const text = composerText.trim();
    if (!text && !media?.gifId && !media?.mediaUrl) return;

    setComposerText('');
    setShowEmojiPicker(false);
    setShowGifPicker(false);

    if (mode === 'server' && activeServerId && activeChannelId) {
      const msgId = makeSafeId('msg');
      const msgPath = `servers/${activeServerId}/channels/${activeChannelId}/messages/${msgId}`;
      const payload: Record<string, unknown> = {
        id: msgId,
        serverId: activeServerId,
        channelId: activeChannelId,
        authorId: user.uid,
        authorName: myProfile.displayName.slice(0, 40),
        text: text.slice(0, 2000),
        createdAt: serverTimestamp(),
      };
      if (myProfile.photoURL && myProfile.photoURL.length <= 512) {
        payload.authorAvatar = myProfile.photoURL;
      }
      if (media?.gifId) payload.gifId = media.gifId.slice(0, 64);
      if (media?.mediaUrl) payload.mediaUrl = media.mediaUrl.slice(0, 512);
      if (replyingTo) {
        payload.replyToId = replyingTo.id.slice(0, 128);
        payload.replyToAuthor = replyingTo.authorName.slice(0, 40);
        payload.replyToText = (replyingTo.text || '[GIF]').slice(0, 160);
      }
      setReplyingTo(null);

      try {
        await setDoc(
          doc(
            db,
            'servers',
            activeServerId,
            'channels',
            activeChannelId,
            'messages',
            msgId,
          ),
          payload,
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, msgPath);
      }
      return;
    }

    if (mode === 'dm' && activeDmThreadId) {
      const msgId = makeSafeId('dm');
      const msgPath = `dmThreads/${activeDmThreadId}/messages/${msgId}`;
      const payload: Record<string, unknown> = {
        id: msgId,
        threadId: activeDmThreadId,
        authorId: user.uid,
        authorName: myProfile.displayName.slice(0, 40),
        text: text.slice(0, 2000),
        createdAt: serverTimestamp(),
      };
      if (myProfile.photoURL && myProfile.photoURL.length <= 512) {
        payload.authorAvatar = myProfile.photoURL;
      }
      if (media?.gifId) payload.gifId = media.gifId.slice(0, 64);
      if (media?.mediaUrl) payload.mediaUrl = media.mediaUrl.slice(0, 512);

      try {
        await setDoc(doc(db, 'dmThreads', activeDmThreadId, 'messages', msgId), payload);
        await updateDoc(doc(db, 'dmThreads', activeDmThreadId), {
          lastMessageText: (text || '[GIF]').slice(0, 160),
          lastMessageAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, msgPath);
      }
    }
  };

  const handleToggleReaction = async (
    msg: ChannelMessage,
    reactionKey: string,
  ) => {
    if (!user || !activeServerId || !activeChannelId) return;
    const tag = `${reactionKey}:${user.uid}`;
    const existing = Array.isArray(msg.reactionTags) ? msg.reactionTags : [];
    const hasTag = existing.includes(tag);
    const nextTags = hasTag
      ? existing.filter((t) => t !== tag)
      : [...existing, tag].slice(0, 60);

    setReactionMenuMsgId(null);
    const msgPath = `servers/${activeServerId}/channels/${activeChannelId}/messages/${msg.id}`;
    try {
      await updateDoc(
        doc(
          db,
          'servers',
          activeServerId,
          'channels',
          activeChannelId,
          'messages',
          msg.id,
        ),
        { reactionTags: nextTags },
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, msgPath);
    }
  };

  const handleTogglePin = async (msg: ChannelMessage) => {
    if (!activeServerId || !activeChannelId) return;
    const msgPath = `servers/${activeServerId}/channels/${activeChannelId}/messages/${msg.id}`;
    try {
      await updateDoc(
        doc(
          db,
          'servers',
          activeServerId,
          'channels',
          activeChannelId,
          'messages',
          msg.id,
        ),
        { isPinned: !msg.isPinned },
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, msgPath);
    }
  };

  const handleSaveEditMessage = async (msg: ChannelMessage) => {
    if (!activeServerId || !activeChannelId) return;
    const cleaned = editingText.trim().slice(0, 2000);
    setEditingMsgId(null);
    if (!cleaned || cleaned === msg.text) return;

    const msgPath = `servers/${activeServerId}/channels/${activeChannelId}/messages/${msg.id}`;
    try {
      await updateDoc(
        doc(
          db,
          'servers',
          activeServerId,
          'channels',
          activeChannelId,
          'messages',
          msg.id,
        ),
        {
          text: cleaned,
          editedAt: serverTimestamp(),
        },
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, msgPath);
    }
  };

  const handleDeleteChannelMessage = async (msgId: string) => {
    if (!activeServerId || !activeChannelId) return;
    const msgPath = `servers/${activeServerId}/channels/${activeChannelId}/messages/${msgId}`;
    try {
      await deleteDoc(
        doc(
          db,
          'servers',
          activeServerId,
          'channels',
          activeChannelId,
          'messages',
          msgId,
        ),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, msgPath);
    }
  };

  const handleDeleteDmMessage = async (msgId: string) => {
    if (!activeDmThreadId) return;
    const msgPath = `dmThreads/${activeDmThreadId}/messages/${msgId}`;
    try {
      await deleteDoc(doc(db, 'dmThreads', activeDmThreadId, 'messages', msgId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, msgPath);
    }
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    username: string;
    status: UserStatus;
    bio: string;
    bannerId: string;
    bannerUrl: string;
    frameId: string;
  }) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: updates.displayName,
        username: updates.username,
        status: updates.status,
        bio: updates.bio,
        bannerId: updates.bannerId,
        bannerUrl: updates.bannerUrl,
        frameId: updates.frameId,
        isPublicProfile: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleSignOut = async () => {
    if (user) {
      if (activeServerId && myVoiceState) {
        try {
          await deleteDoc(doc(db, 'servers', activeServerId, 'voiceMembers', user.uid));
        } catch {
          // Ignore cleanup errors
        }
      }
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          status: 'offline',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if offline
      }
    }
    await signOut(auth);
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleCopyInvite = async () => {
    if (!activeServer) return;
    try {
      await navigator.clipboard.writeText(activeServer.inviteCode);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#1E1F22] text-[#B5BAC1] flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#5865F2] text-white font-bold text-lg flex items-center justify-center">
          S3
        </div>
        <p className="text-sm font-medium">Sohbet v3 yüklənir...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen onOpenLauncher={() => setShowLauncherModal(true)} />
        <LauncherModal
          isOpen={showLauncherModal}
          onClose={() => setShowLauncherModal(false)}
        />
      </>
    );
  }

  const currentProfile: UserProfile = myProfile || {
    uid: user.uid,
    displayName: user.displayName || 'İstifadəçi',
    username: 'istifadeci',
    photoURL: user.photoURL || undefined,
    status: 'online',
    bannerId: 'blurple-wave',
    frameId: 'blurple-ring',
    ny2026Premium: isNewYear2026EventActive(),
    role: myGlobalRole,
  };

  if (isBannedGlobally) {
    return (
      <div className="min-h-screen bg-[#1E1F22] text-[#DBDEE1] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#2B2D31] border border-[#F23F43]/40 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[#F23F43]/15 border border-[#F23F43]/40 text-[#F23F43] flex items-center justify-center mx-auto">
            <Ban className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white">Hesabınız Banlanıb</h1>
            <p className="text-xs text-[#B5BAC1] leading-relaxed">
              Sohbet v3 administrasiyası (Owner / Developer / Admin) tərəfindən hesabınıza{' '}
              <span className="text-[#FCA5A5] font-semibold">Banned</span> rolu təyin edilib. Mesaj yazmaq və serverlərə qoşulmaq məhdudlaşdırılıb.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#F23F43] hover:bg-[#D83438] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıxış et</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-[#313338] text-[#DBDEE1] overflow-hidden select-none sm:select-text">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Combined Navigation (Server Rail + Channel/DM Sidebar) */}
      <div
        className={`fixed inset-y-0 left-0 z-40 flex md:static md:z-auto transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* 1. Server Rail (72px) */}
        <nav
          aria-label="Serverlər"
          className="w-[72px] bg-[#1E1F22] flex flex-col items-center py-3 gap-2 overflow-y-auto shrink-0"
        >
          <div className="relative group flex items-center justify-center w-full">
            {mode === 'dm' && (
              <span className="absolute left-0 w-1 h-9 bg-white rounded-r-full" />
            )}
            <button
              type="button"
              onClick={() => {
                setMode('dm');
                setSearchQuery('');
              }}
              title="Şəxsi Mesajlar (DM)"
              className={`w-12 h-12 flex items-center justify-center transition-all cursor-pointer ${
                mode === 'dm'
                  ? 'rounded-2xl bg-[#5865F2] text-white'
                  : 'rounded-3xl bg-[#313338] text-[#DBDEE1] hover:rounded-2xl hover:bg-[#5865F2] hover:text-white'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
            </button>
          </div>

          <div className="w-8 h-[2px] bg-[#35363C] rounded-full my-0.5" />

          {joinedServers.map((srv) => {
            const isActive = mode === 'server' && activeServerId === srv.id;
            return (
              <div
                key={srv.id}
                className="relative group flex items-center justify-center w-full"
              >
                {isActive && (
                  <span className="absolute left-0 w-1 h-9 bg-white rounded-r-full" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (activeServerId && activeServerId !== srv.id && myVoiceState) {
                      void deleteDoc(
                        doc(db, 'servers', activeServerId, 'voiceMembers', user.uid),
                      ).catch(() => {});
                    }
                    setMode('server');
                    setActiveServerId(srv.id);
                    setSearchQuery('');
                    setMobileNavOpen(false);
                  }}
                  title={srv.tagText ? `${srv.name} [${srv.tagText}]` : srv.name}
                  className={`w-12 h-12 flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'rounded-2xl bg-[#5865F2] text-white'
                      : 'rounded-3xl bg-[#313338] text-[#DBDEE1] hover:rounded-2xl hover:bg-[#5865F2] hover:text-white'
                  }`}
                >
                  {srv.iconText}
                </button>
                {srv.tagText && (
                  <span className="absolute -bottom-1 right-1 px-1 py-[1px] rounded bg-[#1E1F22] border border-[#3F4147] text-[8px] font-bold text-[#E0E7FF] leading-none pointer-events-none shadow">
                    {srv.tagText}
                  </span>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setShowCreateServer(true)}
            title="Server Yarat"
            className="w-12 h-12 rounded-3xl bg-[#313338] text-[#23A55A] hover:rounded-2xl hover:bg-[#23A55A] hover:text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowExploreServers(true)}
            title="Serverlərə Qoşul"
            className="w-12 h-12 rounded-3xl bg-[#313338] text-[#23A55A] hover:rounded-2xl hover:bg-[#23A55A] hover:text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <Compass className="w-5 h-5" />
          </button>
        </nav>

        {/* 2. Channel / DM Sidebar (240px) */}
        <aside className="w-60 bg-[#2B2D31] flex flex-col shrink-0 border-r border-[#1F2023]">
          {/* Server Banner Header OR DM Header */}
          {mode === 'server' && activeServer ? (
            <div className="relative border-b border-[#1F2023] shrink-0 overflow-hidden">
              <div className="h-24 relative">
                <BannerDisplay
                  bannerId={activeServer.bannerId}
                  bannerUrl={activeServer.bannerUrl}
                  alt={activeServer.name}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-bold text-white truncate drop-shadow">
                      {activeServer.name}
                    </span>
                    <ServerTagBadge
                      tagText={activeServer.tagText}
                      tagColor={activeServer.tagColor}
                      tagIcon={activeServer.tagIcon}
                      size="xs"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      title="Dəvət kodunu kopyala"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono text-white/90 bg-black/50 hover:bg-black/75 rounded cursor-pointer"
                    >
                      {copiedInvite ? (
                        <Check className="w-2.5 h-2.5 text-[#23A55A]" />
                      ) : (
                        <Copy className="w-2.5 h-2.5" />
                      )}
                      <span>{activeServer.inviteCode}</span>
                    </button>
                    {canOpenServerSettings && (
                      <button
                        type="button"
                        onClick={() => setShowServerSettings(true)}
                        title="Qrup Ayarları"
                        className="p-1 text-white/90 bg-black/50 hover:bg-black/75 rounded cursor-pointer"
                      >
                        <Settings className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {canOpenServerSettings && (
                <button
                  type="button"
                  onClick={() => setShowServerSettings(true)}
                  className="w-full px-3 py-2 bg-[#232428] hover:bg-[#35373C] border-t border-[#1F2023] flex items-center justify-between text-xs font-semibold text-[#DBDEE1] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Settings className="w-3.5 h-3.5 text-[#B5BAC1]" />
                    <span>Qrup Ayarları</span>
                  </span>
                  <span className="text-[10px] text-[#949BA4]">Düzənlə</span>
                </button>
              )}
            </div>
          ) : (
            <div className="h-12 px-4 border-b border-[#1F2023] flex items-center shrink-0">
              <span className="text-sm font-bold text-white truncate">
                Şəxsi Mesajlar
              </span>
            </div>
          )}

          {/* Channels / DMs List */}
          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
            {mode === 'server' ? (
              activeServer ? (
                <>
                  {/* Text Channels */}
                  <div className="space-y-1">
                    <div className="px-2 flex items-center justify-between text-[11px] font-semibold text-[#949BA4]">
                      <span>MƏTN KANALLARI</span>
                      <button
                        type="button"
                        onClick={() => setShowCreateChannel(true)}
                        aria-label="Kanal yarat"
                        className="p-0.5 hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {channels.map((ch) => {
                      const active = ch.id === activeChannelId;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            setActiveChannelId(ch.id);
                            setReplyingTo(null);
                            setShowPinnedDrawer(false);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#404249] text-white font-medium'
                              : 'text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]'
                          }`}
                        >
                          <Hash className="w-4 h-4 text-[#80848E] shrink-0" />
                          <span className="truncate">{ch.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Voice Channels */}
                  <div className="space-y-1.5">
                    <div className="px-2 text-[11px] font-semibold text-[#949BA4]">
                      SƏSLİ KANALLAR
                    </div>
                    {VOICE_CHANNELS.map((vc) => {
                      const inThisChannel = myVoiceState?.channelId === vc.id;
                      const occupants = voiceMembers.filter((v) => v.channelId === vc.id);
                      return (
                        <div key={vc.id} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => void handleJoinVoiceChannel(vc.id)}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer ${
                              inThisChannel
                                ? 'bg-[#35373C] text-white font-medium'
                                : 'text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]'
                            }`}
                          >
                            <Volume2 className="w-4 h-4 text-[#80848E] shrink-0" />
                            <span className="truncate">{vc.name}</span>
                          </button>

                          {occupants.length > 0 && (
                            <div className="pl-6 space-y-1">
                              {occupants.map((occ) => {
                                const prof = userById.get(occ.uid);
                                return (
                                  <div
                                    key={occ.uid}
                                    className="flex items-center justify-between gap-2 px-2 py-1 rounded text-xs text-[#DBDEE1]"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <AvatarWithFrame
                                        name={prof?.displayName || 'Üzv'}
                                        photoURL={prof?.photoURL}
                                        frameId={prof?.frameId}
                                        size="sm"
                                      />
                                      <span className="truncate">
                                        {prof?.displayName || 'Üzv'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 text-[#949BA4] shrink-0">
                                      {occ.muted && (
                                        <MicOff className="w-3 h-3 text-[#F23F43]" />
                                      )}
                                      {occ.deafened && (
                                        <HeadphoneOff className="w-3 h-3 text-[#F23F43]" />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="px-3 py-6 text-center space-y-3">
                  <p className="text-xs text-[#949BA4]">
                    Hələ heç bir serverə qoşulmamısınız.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCreateServer(true)}
                    className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md cursor-pointer"
                  >
                    + Server Yarat
                  </button>
                </div>
              )
            ) : (
              <div className="space-y-3">
                <div className="px-2 text-[11px] font-semibold text-[#949BA4]">
                  SON SÖHBƏTLƏR ({dmThreads.length})
                </div>

                {dmThreads.length === 0 ? (
                  <p className="px-2 text-xs text-[#949BA4]">
                    Aşağıdakı istifadəçilərdən birini seçib şəxsi söhbətə başlayın.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {dmThreads.map((thread) => {
                      const peerId = thread.participantIds.find((id) => id !== user.uid);
                      const peer = peerId ? userById.get(peerId) : undefined;
                      const active = activeDmThreadId === thread.id;
                      return (
                        <button
                          key={thread.id}
                          type="button"
                          onClick={() => {
                            setActiveDmThreadId(thread.id);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-md text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#404249] text-white'
                              : 'text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]'
                          }`}
                        >
                          <AvatarWithFrame
                            name={peer?.displayName || 'İstifadəçi'}
                            photoURL={peer?.photoURL}
                            frameId={peer?.frameId}
                            status={peer?.status || 'offline'}
                            size="sm"
                            statusBorderClass="border-[#2B2D31]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">
                              {peer?.displayName || 'İstifadəçi'}
                            </p>
                            {thread.lastMessageText && (
                              <p className="text-[11px] text-[#949BA4] truncate">
                                {thread.lastMessageText}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2 border-t border-[#3F4147] space-y-1">
                  <div className="px-2 text-[11px] font-semibold text-[#949BA4]">
                    BÜTÜN İSTİFADƏÇİLƏR
                  </div>
                  {allUsers
                    .filter((u) => u.uid !== user.uid)
                    .map((other) => {
                      const otherRole = normalizeRole(other.role);
                      return (
                        <button
                          key={other.uid}
                          type="button"
                          onClick={() => void handleStartDm(other.uid)}
                          className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-[#949BA4] hover:bg-[#35373C] hover:text-white transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarWithFrame
                              name={other.displayName}
                              photoURL={other.photoURL}
                              frameId={other.frameId}
                              status={other.status}
                              size="sm"
                              statusBorderClass="border-[#2B2D31]"
                            />
                            <span
                              className={`text-xs font-medium truncate ${ROLE_META[otherRole].textClass}`}
                            >
                              {other.displayName}
                            </span>
                          </div>
                          <RoleBadge role={otherRole} compact hideMember />
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Active Voice Connection Panel */}
          {myVoiceState && (
            <div className="bg-[#232428] border-t border-[#1F2023] px-3 py-2 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#23A55A] truncate">
                  Səs Bağlantısı Aktiv
                </p>
                <p className="text-[11px] text-[#949BA4] truncate">
                  {VOICE_CHANNELS.find((v) => v.id === myVoiceState.channelId)?.name ||
                    'Səsli Kanal'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleLeaveVoice()}
                title="Səsdən çıx"
                className="p-1.5 text-[#B5BAC1] hover:text-[#F23F43] hover:bg-[#35373C] rounded cursor-pointer shrink-0"
              >
                <PhoneOff className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Bottom User Control Dock (#232428) */}
          <div className="bg-[#232428] px-2.5 py-2 flex items-center justify-between gap-2 shrink-0 border-t border-[#1F2023]">
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-2 min-w-0 flex-1 p-1 rounded hover:bg-[#35373C] transition-colors text-left cursor-pointer"
            >
              <AvatarWithFrame
                name={currentProfile.displayName}
                photoURL={currentProfile.photoURL}
                frameId={currentProfile.frameId}
                status={currentProfile.status}
                size="sm"
                statusBorderClass="border-[#232428]"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {currentProfile.displayName}
                  </p>
                  {mode === 'server' && activeServer?.tagText && (
                    <ServerTagBadge
                      tagText={activeServer.tagText}
                      tagColor={activeServer.tagColor}
                      tagIcon={activeServer.tagIcon}
                      size="xs"
                    />
                  )}
                  <RoleBadge role={myEffectiveRole} compact hideMember />
                </div>
                <p className="text-[11px] text-[#949BA4] truncate">
                  @{currentProfile.username}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              {myVoiceState && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleToggleVoiceMute()}
                    title={myVoiceState.muted ? 'Mikrofonu aç' : 'Mikrofonu bağla'}
                    className={`p-1.5 rounded hover:bg-[#35373C] cursor-pointer ${
                      myVoiceState.muted ? 'text-[#F23F43]' : 'text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    {myVoiceState.muted ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleVoiceDeafen()}
                    title={myVoiceState.deafened ? 'Səsi aç' : 'Səsi bağla'}
                    className={`p-1.5 rounded hover:bg-[#35373C] cursor-pointer ${
                      myVoiceState.deafened
                        ? 'text-[#F23F43]'
                        : 'text-[#B5BAC1] hover:text-white'
                    }`}
                  >
                    {myVoiceState.deafened ? (
                      <HeadphoneOff className="w-4 h-4" />
                    ) : (
                      <Headphones className="w-4 h-4" />
                    )}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                title="Profil, Banner & Çərçivə"
                className="p-1.5 text-[#B5BAC1] hover:text-white hover:bg-[#35373C] rounded cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Çıxış et"
                className="p-1.5 text-[#B5BAC1] hover:text-[#F23F43] hover:bg-[#35373C] rounded cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* 3. Main Chat Area (#313338) */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#313338] relative">
        {/* Top Channel Header */}
        <header className="h-12 px-4 border-b border-[#1F2023] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Menyu"
              className="md:hidden p-1.5 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {mode === 'server' && activeChannel ? (
              <>
                <Hash className="w-5 h-5 text-[#80848E] shrink-0" />
                <h1 className="text-sm font-bold text-white whitespace-nowrap shrink-0">
                  {activeChannel.name}
                </h1>
                {activeServer?.tagText && (
                  <ServerTagBadge
                    tagText={activeServer.tagText}
                    tagColor={activeServer.tagColor}
                    tagIcon={activeServer.tagIcon}
                    size="xs"
                  />
                )}
                {activeChannel.topic && (
                  <>
                    <span className="hidden sm:inline text-[#4E5058]">|</span>
                    <p className="hidden sm:block text-xs text-[#949BA4] truncate">
                      {activeChannel.topic}
                    </p>
                  </>
                )}
              </>
            ) : mode === 'dm' && activeDmPeer ? (
              <>
                <span className="text-sm font-bold text-white whitespace-nowrap">
                  @{activeDmPeer.displayName}
                </span>
                <span className="text-xs text-[#949BA4]">
                  · {activeDmPeer.status === 'online' ? 'Onlayn' : 'Oflayn'}
                </span>
              </>
            ) : (
              <h1 className="text-sm font-bold text-white">Sohbet v3</h1>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative hidden sm:block w-44">
              <Search className="w-3.5 h-3.5 text-[#949BA4] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mesajlarda axtar..."
                className="w-full pl-8 pr-2.5 py-1 text-xs bg-[#1E1F22] text-[#DBDEE1] placeholder-[#949BA4] rounded-md border border-transparent focus:border-[#5865F2] focus:outline-none"
              />
            </div>

            {mode === 'server' && activeServer && (
              <>
                <button
                  type="button"
                  onClick={() => setShowPinnedDrawer((v) => !v)}
                  title="Sabitlənmiş Mesajlar"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-[#383A40] transition-colors cursor-pointer text-xs ${
                    showPinnedDrawer ? 'text-white bg-[#383A40]' : 'text-[#B5BAC1]'
                  }`}
                >
                  <Pin className="w-4 h-4" />
                  {pinnedMessages.length > 0 && (
                    <span className="tabular-nums font-semibold">
                      {pinnedMessages.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowMembersPane((v) => !v)}
                  title="Üzvlər siyahısı"
                  className={`p-1.5 rounded hover:bg-[#383A40] transition-colors cursor-pointer ${
                    showMembersPane ? 'text-white' : 'text-[#B5BAC1]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                </button>
              </>
            )}

            {canManageRoles(myEffectiveRole) && (
              <button
                type="button"
                onClick={() => setShowRoleManager(true)}
                title="Rol İdarəetməsi (Owner / Developer / Admin)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#E9D5FF] bg-[#9333EA]/25 hover:bg-[#9333EA]/40 border border-[#C084FC]/40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#C084FC]" />
                <span className="hidden sm:inline">Rollar</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLauncherModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">.bat Yüklə</span>
            </button>
          </div>
        </header>

        {/* Pinned Messages Popover */}
        {showPinnedDrawer && mode === 'server' && (
          <div className="absolute top-12 right-4 z-30 w-80 sm:w-96 bg-[#2B2D31] border border-[#1F2023] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1F2023] flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                Sabitlənmiş Mesajlar ({pinnedMessages.length})
              </span>
              <button
                type="button"
                onClick={() => setShowPinnedDrawer(false)}
                className="p-1 text-[#B5BAC1] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3 space-y-2 max-h-72 overflow-y-auto">
              {pinnedMessages.length === 0 ? (
                <p className="text-xs text-[#949BA4] text-center py-6">
                  Bu kanalda hələ sabit mesaj yoxdur.
                </p>
              ) : (
                pinnedMessages.map((pm) => (
                  <div
                    key={pm.id}
                    className="p-2.5 rounded-lg bg-[#313338] border border-[#1F2023] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#949BA4]">
                      <span className="font-semibold text-white">{pm.authorName}</span>
                      <span className="tabular-nums">{formatTimestamp(pm.createdAt)}</span>
                    </div>
                    <p className="text-xs text-[#DBDEE1] break-words">
                      {pm.text || '[GIF]'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Empty / Welcome State */}
        {mode === 'server' && !activeServer ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="bg-[#2B2D31] border border-[#1F2023] rounded-xl max-w-md w-full p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#5865F2] text-white font-bold text-lg flex items-center justify-center mx-auto">
                S3
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-white">Sohbet v3-ə xoş gəlmisiniz</h2>
                <p className="text-sm text-[#B5BAC1] leading-relaxed">
                  Öz Discord serverinizi yaradın və ya dəvət kodu ilə mövcud serverlərdən birinə qoşulun.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreateServer(true)}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-lg transition-colors cursor-pointer"
                >
                  + Yeni Server Yarat
                </button>
                <button
                  type="button"
                  onClick={() => setShowExploreServers(true)}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#23A55A] hover:bg-[#1E8E4C] rounded-lg transition-colors cursor-pointer"
                >
                  Serverlərə Qoşul
                </button>
              </div>
            </div>
          </div>
        ) : mode === 'server' && isBannedInActiveServer ? (
          <div className="flex-1 flex items-center justify-center p-6 text-center">
            <div className="max-w-sm bg-[#2B2D31] border border-[#F23F43]/40 rounded-xl p-6 space-y-3">
              <Ban className="w-10 h-10 text-[#F23F43] mx-auto" />
              <h2 className="text-base font-bold text-white">
                Bu serverdə banlanmısınız
              </h2>
              <p className="text-xs text-[#B5BAC1] leading-relaxed">
                Bu serverdə rolunuz <strong className="text-[#FCA5A5]">Banned</strong> olaraq təyin edildiyi üçün kanalları oxuya və mesaj yaza bilməzsiniz.
              </p>
            </div>
          </div>
        ) : mode === 'dm' && !activeDmThreadId ? (
          <div className="flex-1 flex items-center justify-center p-6 text-center">
            <div className="max-w-sm space-y-2">
              <MessageSquare className="w-10 h-10 text-[#80848E] mx-auto" />
              <h2 className="text-base font-bold text-white">Şəxsi Mesajlar</h2>
              <p className="text-xs text-[#B5BAC1]">
                Soldakı istifadəçilər siyahısından birini seçib təkbətək söhbətə başlayın.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-1">
              {(mode === 'server' ? filteredChannelMessages : filteredDmMessages).length ===
              0 ? (
                <div className="py-16 text-center space-y-2">
                  <Hash className="w-10 h-10 text-[#80848E] mx-auto" />
                  <p className="text-base font-bold text-white">
                    {mode === 'server' && activeChannel
                      ? `#${activeChannel.name} kanalına xoş gəlmisiniz!`
                      : 'Söhbətə başlayın'}
                  </p>
                  <p className="text-xs text-[#949BA4]">
                    {searchQuery
                      ? 'Axtarışa uyğun mesaj tapılmadı.'
                      : 'Aşağıdan ilk mesajı və ya GIF-i göndərin.'}
                  </p>
                </div>
              ) : mode === 'server' ? (
                filteredChannelMessages.map((msg, index) => {
                  const prev = filteredChannelMessages[index - 1];
                  const isGrouped =
                    prev &&
                    prev.authorId === msg.authorId &&
                    !msg.replyToId &&
                    msg.createdAt &&
                    prev.createdAt &&
                    msg.createdAt.toMillis() - prev.createdAt.toMillis() < 300000;
                  const canDelete =
                    msg.authorId === user.uid ||
                    activeServer?.ownerId === user.uid ||
                    isModeratorInActiveServer;
                  const canEdit = msg.authorId === user.uid;
                  const canPin =
                    msg.authorId === user.uid ||
                    activeServer?.ownerId === user.uid ||
                    isModeratorInActiveServer;
                  const authorProf = userById.get(msg.authorId);
                  const authorRole = resolveEffectiveRole(
                    authorProf?.role,
                    serverRoleByUid.get(msg.authorId),
                  );

                  // Aggregate reaction tags
                  const reactionTags = Array.isArray(msg.reactionTags)
                    ? msg.reactionTags
                    : [];
                  const reactionCounts = REACTION_DEFS.map((def) => {
                    const usersForEmoji = reactionTags.filter((t) =>
                      t.startsWith(`${def.key}:`),
                    );
                    return {
                      ...def,
                      count: usersForEmoji.length,
                      reactedByMe: usersForEmoji.includes(`${def.key}:${user.uid}`),
                    };
                  }).filter((r) => r.count > 0);

                  return (
                    <div
                      key={msg.id}
                      className={`group relative rounded-md px-2 py-1 hover:bg-[#2E3035] transition-colors ${
                        msg.isPinned ? 'bg-[#F0B232]/5' : ''
                      } ${isGrouped ? 'mt-0.5' : 'mt-3 pt-1.5'}`}
                    >
                      {msg.replyToAuthor && (
                        <div className="flex items-center gap-2 text-xs text-[#949BA4] pl-12 mb-1">
                          <Reply className="w-3 h-3 rotate-180 shrink-0" />
                          <span className="font-semibold text-[#DBDEE1]">
                            @{msg.replyToAuthor}
                          </span>
                          <span className="truncate max-w-md">{msg.replyToText}</span>
                        </div>
                      )}

                      <div className="flex items-start gap-3">
                        {isGrouped ? (
                          <div className="w-10 shrink-0 text-[10px] text-[#949BA4] opacity-0 group-hover:opacity-100 text-right pr-1 pt-1 tabular-nums">
                            {msg.createdAt
                              ? msg.createdAt.toDate().toLocaleTimeString('az-AZ', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectedUser({
                                profile: authorProf || {
                                  uid: msg.authorId,
                                  displayName: msg.authorName,
                                  username: msg.authorId.slice(0, 8),
                                  status: 'online',
                                },
                                role: authorRole,
                              })
                            }
                            className="shrink-0 mt-0.5 cursor-pointer"
                          >
                            <AvatarWithFrame
                              name={authorProf?.displayName || msg.authorName}
                              photoURL={authorProf?.photoURL || msg.authorAvatar}
                              frameId={authorProf?.frameId}
                              size="md"
                            />
                          </button>
                        )}

                        <div className="min-w-0 flex-1">
                          {!isGrouped && (
                            <div className="flex items-center flex-wrap gap-2 mb-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setInspectedUser({
                                    profile: authorProf || {
                                      uid: msg.authorId,
                                      displayName: msg.authorName,
                                      username: msg.authorId.slice(0, 8),
                                      status: 'online',
                                    },
                                    role: authorRole,
                                  })
                                }
                                className={`text-sm font-semibold hover:underline cursor-pointer ${ROLE_META[authorRole].textClass}`}
                              >
                                {authorProf?.displayName || msg.authorName}
                              </button>
                              <ServerTagBadge
                                tagText={activeServer?.tagText}
                                tagColor={activeServer?.tagColor}
                                tagIcon={activeServer?.tagIcon}
                                size="xs"
                              />
                              <RoleBadge role={authorRole} compact hideMember />
                              <span className="text-[11px] text-[#949BA4] tabular-nums">
                                {formatTimestamp(msg.createdAt)}
                              </span>
                              {msg.isPinned && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] text-[#F0B232]">
                                  <Pin className="w-3 h-3" />
                                  <span>Sabit</span>
                                </span>
                              )}
                            </div>
                          )}

                          {editingMsgId === msg.id ? (
                            <div className="space-y-1.5 py-1">
                              <input
                                type="text"
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void handleSaveEditMessage(msg);
                                  } else if (e.key === 'Escape') {
                                    setEditingMsgId(null);
                                  }
                                }}
                                autoFocus
                                className="w-full px-3 py-1.5 text-sm bg-[#383A40] text-white rounded border border-[#5865F2] focus:outline-none"
                              />
                              <div className="flex gap-2 text-[11px] text-[#949BA4]">
                                <button
                                  type="button"
                                  onClick={() => setEditingMsgId(null)}
                                  className="hover:underline cursor-pointer"
                                >
                                  Ləğv et (Esc)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleSaveEditMessage(msg)}
                                  className="text-[#5865F2] font-semibold hover:underline cursor-pointer"
                                >
                                  Saxla (Enter)
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              {msg.text && (
                                <p className="text-sm text-[#DBDEE1] whitespace-pre-wrap break-words leading-relaxed">
                                  {msg.text}
                                  {msg.editedAt && (
                                    <span className="ml-1.5 text-[10px] text-[#949BA4]">
                                      (düzəldildi)
                                    </span>
                                  )}
                                </p>
                              )}
                              <GifMessageCard
                                gifId={msg.gifId}
                                mediaUrl={msg.mediaUrl}
                              />
                            </>
                          )}

                          {/* Reaction Badges */}
                          {reactionCounts.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {reactionCounts.map((r) => (
                                <button
                                  key={r.key}
                                  type="button"
                                  onClick={() => void handleToggleReaction(msg, r.key)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs border transition-colors cursor-pointer ${
                                    r.reactedByMe
                                      ? 'bg-[#5865F2]/25 border-[#5865F2] text-white'
                                      : 'bg-[#2B2D31] border-[#1F2023] text-[#B5BAC1] hover:border-[#4E5058]'
                                  }`}
                                >
                                  <span>{r.emoji}</span>
                                  <span className="tabular-nums text-[11px] font-medium">
                                    {r.count}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Quick Reaction Picker Popup */}
                      {reactionMenuMsgId === msg.id && (
                        <div className="absolute right-4 -top-11 z-20 bg-[#2B2D31] border border-[#1F2023] rounded-lg px-2 py-1 flex items-center gap-1 shadow-xl">
                          {REACTION_DEFS.map((r) => (
                            <button
                              key={r.key}
                              type="button"
                              onClick={() => void handleToggleReaction(msg, r.key)}
                              title={r.label}
                              className="p-1 text-base hover:bg-[#383A40] rounded cursor-pointer"
                            >
                              {r.emoji}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Hover Message Actions */}
                      <div className="hidden group-hover:flex items-center gap-0.5 absolute right-3 -top-3 bg-[#313338] border border-[#1F2023] rounded-md px-1 py-0.5 shadow-md">
                        <button
                          type="button"
                          onClick={() =>
                            setReactionMenuMsgId((cur) =>
                              cur === msg.id ? null : msg.id,
                            )
                          }
                          title="Reaksiya əlavə et"
                          className="p-1 text-[#B5BAC1] hover:text-white rounded hover:bg-[#383A40] cursor-pointer"
                        >
                          <SmilePlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyingTo(msg)}
                          title="Cavabla"
                          className="p-1 text-[#B5BAC1] hover:text-white rounded hover:bg-[#383A40] cursor-pointer"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                        {canPin && (
                          <button
                            type="button"
                            onClick={() => void handleTogglePin(msg)}
                            title={msg.isPinned ? 'Sabitdən çıxar' : 'Sabitlə'}
                            className={`p-1 rounded hover:bg-[#383A40] cursor-pointer ${
                              msg.isPinned
                                ? 'text-[#F0B232]'
                                : 'text-[#B5BAC1] hover:text-white'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditingText(msg.text);
                            }}
                            title="Düzəliş et"
                            className="p-1 text-[#B5BAC1] hover:text-white rounded hover:bg-[#383A40] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteChannelMessage(msg.id)}
                            title="Sil"
                            className="p-1 text-[#B5BAC1] hover:text-[#F23F43] rounded hover:bg-[#383A40] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                filteredDmMessages.map((msg) => {
                  const canDelete = msg.authorId === user.uid;
                  const authorProf = userById.get(msg.authorId);
                  return (
                    <div
                      key={msg.id}
                      className="group relative flex items-start gap-3 px-2 py-1.5 rounded-md hover:bg-[#2E3035]"
                    >
                      <AvatarWithFrame
                        name={authorProf?.displayName || msg.authorName}
                        photoURL={authorProf?.photoURL || msg.authorAvatar}
                        frameId={authorProf?.frameId}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-white">
                            {authorProf?.displayName || msg.authorName}
                          </span>
                          <span className="text-[11px] text-[#949BA4] tabular-nums">
                            {formatTimestamp(msg.createdAt)}
                          </span>
                        </div>
                        {msg.text && (
                          <p className="text-sm text-[#DBDEE1] whitespace-pre-wrap break-words leading-relaxed">
                            {msg.text}
                          </p>
                        )}
                        <GifMessageCard gifId={msg.gifId} mediaUrl={msg.mediaUrl} />
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteDmMessage(msg.id)}
                          title="Sil"
                          className="hidden group-hover:flex p-1.5 text-[#B5BAC1] hover:text-[#F23F43] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={feedEndRef} />
            </div>

            {/* Composer */}
            <div className="px-4 sm:px-6 pb-5 pt-1 shrink-0 relative">
              {replyingTo && (
                <div className="bg-[#2B2D31] border border-b-0 border-[#1F2023] rounded-t-lg px-4 py-2 flex items-center justify-between text-xs text-[#B5BAC1]">
                  <span className="truncate">
                    <strong className="text-white">@{replyingTo.authorName}</strong> mesajına cavab:{' '}
                    {(replyingTo.text || '[GIF]').slice(0, 70)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    aria-label="Cavabı ləğv et"
                    className="p-0.5 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <GifPicker
                isOpen={showGifPicker}
                onClose={() => setShowGifPicker(false)}
                onSelectGif={(gifId) => void handleSendMessage({ gifId })}
                onSelectMediaUrl={(mediaUrl) => void handleSendMessage({ mediaUrl })}
              />

              {showEmojiPicker && (
                <div className="absolute bottom-16 right-6 bg-[#2B2D31] border border-[#1F2023] rounded-lg p-2 flex items-center gap-1.5 shadow-xl z-20">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setComposerText((prev) => `${prev}${emoji}`);
                        setShowEmojiPicker(false);
                      }}
                      className="p-1.5 text-lg hover:bg-[#383A40] rounded cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <div
                className={`bg-[#383A40] px-4 py-2.5 flex items-end gap-2 ${
                  replyingTo ? 'rounded-b-lg' : 'rounded-lg'
                }`}
              >
                <textarea
                  rows={1}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder={
                    mode === 'server' && activeChannel
                      ? `#${activeChannel.name} kanalına mesaj yaz...`
                      : `@${activeDmPeer?.displayName || 'istifadəçi'} üçün mesaj yaz...`
                  }
                  className="flex-1 resize-none bg-transparent text-sm text-[#DBDEE1] placeholder-[#949BA4] focus:outline-none max-h-32"
                />

                <button
                  type="button"
                  onClick={() => {
                    setShowGifPicker((v) => !v);
                    setShowEmojiPicker(false);
                  }}
                  aria-label="GIF göndər"
                  className={`px-2 py-1 text-[11px] font-bold rounded border transition-colors cursor-pointer shrink-0 ${
                    showGifPicker
                      ? 'bg-[#5865F2] border-[#5865F2] text-white'
                      : 'bg-[#2B2D31] border-[#4E5058] text-[#B5BAC1] hover:text-white'
                  }`}
                >
                  GIF
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowEmojiPicker((v) => !v);
                    setShowGifPicker(false);
                  }}
                  aria-label="Emoji"
                  className="p-1.5 text-[#B5BAC1] hover:text-white rounded cursor-pointer shrink-0"
                >
                  <Smile className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleSendMessage()}
                  disabled={!composerText.trim()}
                  aria-label="Göndər"
                  className="p-1.5 text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-40 rounded-md transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {/* 4. Right Member List (240px) */}
      {mode === 'server' && activeServer && showMembersPane && (
        <aside className="hidden lg:flex w-60 bg-[#2B2D31] border-l border-[#1F2023] flex-col p-3 space-y-5 overflow-y-auto shrink-0">
          {[
            { label: 'OWNER', items: ownerMembers, role: 'owner' as UserRole },
            {
              label: 'DEVELOPER',
              items: developerMembers,
              role: 'developer' as UserRole,
            },
            { label: 'ADMIN', items: adminMembers, role: 'admin' as UserRole },
            { label: 'ÜZVLƏR', items: regularMembers, role: 'member' as UserRole },
            { label: 'BANNED', items: bannedMembers, role: 'banned' as UserRole },
          ]
            .filter((group) => group.items.length > 0 || group.role === 'member')
            .map((group) => (
              <div key={group.role} className="space-y-1.5">
                <p className="px-2 text-[11px] font-bold uppercase tracking-wide text-[#949BA4] flex items-center gap-1.5">
                  <span>{group.label}</span>
                  <span>—</span>
                  <span>{group.items.length}</span>
                </p>
                {group.items.length === 0 ? (
                  <p className="px-2 text-xs text-[#80848E]">
                    Dəvət kodunu ({activeServer.inviteCode}) paylaşaraq dostlarınızı çağırın.
                  </p>
                ) : (
                  group.items.map(({ profile, role }) => (
                    <button
                      key={profile.uid}
                      type="button"
                      onClick={() => setInspectedUser({ profile, role })}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[#35373C] text-left transition-colors cursor-pointer"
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
                          <div className="flex items-center gap-1 min-w-0">
                            <p
                              className={`text-xs font-semibold truncate ${ROLE_META[role].textClass}`}
                            >
                              {profile.displayName}
                            </p>
                            <ServerTagBadge
                              tagText={activeServer.tagText}
                              tagColor={activeServer.tagColor}
                              tagIcon={activeServer.tagIcon}
                              size="xs"
                            />
                          </div>
                          <p className="text-[11px] text-[#949BA4] truncate">
                            @{profile.username}
                          </p>
                        </div>
                      </div>
                      <RoleBadge role={role} compact hideMember />
                    </button>
                  ))
                )}
              </div>
            ))}
        </aside>
      )}

      {/* Modals & Popovers */}
      <UserProfilePopover
        profile={inspectedUser?.profile || null}
        role={inspectedUser?.role}
        callerRole={myEffectiveRole}
        serverTag={
          mode === 'server' && activeServer?.tagText
            ? {
                tagText: activeServer.tagText,
                tagColor: activeServer.tagColor,
                tagIcon: activeServer.tagIcon,
              }
            : undefined
        }
        isSelf={inspectedUser?.profile.uid === user.uid}
        onClose={() => setInspectedUser(null)}
        onStartDm={(uid) => void handleStartDm(uid)}
        onEditSelf={() => setShowProfileModal(true)}
        onChangeRole={handleChangeUserRole}
      />

      <RoleManagerModal
        isOpen={showRoleManager}
        onClose={() => setShowRoleManager(false)}
        users={allUsers}
        myUid={user.uid}
        callerRole={myEffectiveRole}
        serverRoleByUid={serverRoleByUid}
        onChangeRole={handleChangeUserRole}
      />

      <CreateServerModal
        isOpen={showCreateServer}
        onClose={() => setShowCreateServer(false)}
        hasNy2026Premium={Boolean(currentProfile.ny2026Premium)}
        onCreate={handleCreateServer}
      />

      {showServerSettings && activeServer && (
        <ServerSettingsModal
          isOpen={showServerSettings}
          onClose={() => setShowServerSettings(false)}
          server={activeServer}
          channels={channels}
          members={memberProfiles}
          myUid={user.uid}
          callerRole={myEffectiveRole}
          isServerOwner={isOwnerOfActiveServer}
          hasNy2026Premium={Boolean(currentProfile.ny2026Premium)}
          onSaveOverviewAndStyle={handleSaveServerSettings}
          onCreateChannel={handleCreateChannel}
          onUpdateChannel={handleUpdateChannel}
          onDeleteChannel={handleDeleteChannel}
          onChangeMemberRole={handleChangeServerMemberRole}
          onKickMember={handleKickMember}
          onDeleteServer={handleDeleteServer}
        />
      )}

      <ExploreServersModal
        isOpen={showExploreServers}
        onClose={() => setShowExploreServers(false)}
        publicServers={publicServers}
        joinedServerIds={joinedServerIds}
        onJoinServer={handleJoinServer}
      />

      <CreateChannelModal
        isOpen={showCreateChannel}
        onClose={() => setShowCreateChannel(false)}
        onCreate={handleCreateChannel}
      />

      {showProfileModal && myProfile && (
        <ProfileSettingsModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          profile={myProfile}
          onSave={handleSaveProfile}
        />
      )}

      <LauncherModal
        isOpen={showLauncherModal}
        onClose={() => setShowLauncherModal(false)}
      />
    </div>
  );
}
