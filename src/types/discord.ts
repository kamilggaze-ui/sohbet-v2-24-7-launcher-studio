import type { Timestamp } from 'firebase/firestore';

export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type UserRole = 'owner' | 'developer' | 'admin' | 'member' | 'banned';
export type ServerTagIcon =
  | 'flame'
  | 'crown'
  | 'zap'
  | 'shield'
  | 'star'
  | 'snowflake';

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  photoURL?: string;
  status: UserStatus;
  bio?: string;
  bannerId?: string;
  bannerUrl?: string;
  frameId?: string;
  ny2026Premium?: boolean;
  role?: UserRole;
  isPublicProfile?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DiscordServer {
  id: string;
  name: string;
  iconText: string;
  inviteCode: string;
  bannerId?: string;
  bannerUrl?: string;
  tagText?: string;
  tagColor?: string;
  tagIcon?: ServerTagIcon;
  isPublic: boolean;
  ownerId: string;
  createdAt?: Timestamp;
}

export interface ServerMember {
  uid: string;
  serverId: string;
  role: UserRole;
  joinedAt?: Timestamp;
}

export interface VoiceMember {
  uid: string;
  serverId: string;
  channelId: string;
  muted: boolean;
  deafened: boolean;
  joinedAt?: Timestamp;
}

export interface ServerChannel {
  id: string;
  serverId: string;
  name: string;
  topic?: string;
  createdBy: string;
  createdAt?: Timestamp;
}

export interface ChannelMessage {
  id: string;
  serverId: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  gifId?: string;
  mediaUrl?: string;
  isPinned?: boolean;
  reactionTags?: string[];
  replyToId?: string;
  replyToAuthor?: string;
  replyToText?: string;
  createdAt?: Timestamp;
  editedAt?: Timestamp;
}

export interface DmThread {
  id: string;
  participantIds: string[];
  lastMessageText?: string;
  lastMessageAt?: Timestamp;
  createdAt?: Timestamp;
}

export interface DmMessage {
  id: string;
  threadId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  gifId?: string;
  mediaUrl?: string;
  createdAt?: Timestamp;
}
