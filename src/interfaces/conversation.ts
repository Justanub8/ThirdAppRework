import { IProfileUser } from '~/interfaces/auth';
import { IMessage } from '~/interfaces/message';

export type ConversationRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface IConversationMember {
  id: string;
  conversationId: string;
  userId: string;
  role: ConversationRole;
  nickname?: string | null;
  /** seq of the newest message this member has read. */
  lastReadSeq?: number;
  /** Messages with seq <= this were deleted by this member ("delete chat"). */
  clearedSeq?: number;
  isHidden?: boolean;
  joinedAt: Date;
  user?: IProfileUser;
}

export interface IConversation {
  id?: string;
  name?: string | null;
  nickname?: string | null;
  avatarUrl?: string | null;
  members: IConversationMember[];
  lastMessage?: IMessage;
  PinnedMessages?: IMessage[];
  pinnedMessages?: IMessage[];
  isGroup: boolean;
  /** seq of the newest message in the conversation. */
  lastSeq?: number;
  createdAt: Date;
  updatedAt?: Date;
}

export interface IResponseGetConversation {
  conversation: IConversation;
}

/** Tabs on the conversation's shared content screen. */
export type SharedContentType = 'media' | 'file' | 'link';

/** A photo, video or file shared in a conversation. */
export interface ISharedMedia {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  type: 'image' | 'video' | 'file' | string;
  messageId?: string | null;
  createdAt: string;
}

/** A message whose text contains at least one link. */
export interface ISharedLinkMessage {
  id: string;
  content: string | null;
  createdAt: string;
  sender?: {
    id: string;
    username?: string;
    name?: string | null;
    avatarUrl?: string | null;
  };
}

export interface SharedContentPage<T> {
  data: T[];
  nextCursor: string | null;
}
