import { IProfileUser } from '~/interfaces/auth';
import { IMedia } from '~/interfaces/media';
import { IEmoji } from '~/interfaces/emoji';

export type MessageStatus =
  | 'Edited'
  | 'Deleted'
  | 'Pinned'
  | 'None'
  | 'Sending'
  | 'Failed';

export type { IEmoji };

/** The quoted message shown inside a reply (server: MESSAGE_REPLY_PREVIEW_SELECT). */
export interface IMessageReplyPreview {
  id: string;
  seq: number;
  content?: string | null;
  status?: MessageStatus;
  senderId?: string;
  sender?: Partial<IProfileUser>;
  /** At most the first attachment, for a "Photo"/"Video" label or thumbnail. */
  media?: IMedia[];
}

export interface IMessage {
  id?: string;
  tempId?: string;
  conversationId: string;
  senderId?: string;
  sender?: Partial<IProfileUser>;
  content?: string | null;
  status?: MessageStatus;
  seq?: number;
  media?: IMedia[];
  replyToId?: string | null;
  /** null when the quoted message no longer exists. */
  replyTo?: IMessageReplyPreview | null;
  emojis?: IEmoji[];
  createdAt: Date | string;
  updatedAt?: Date | string;
}

/** GET /messages/:conversationId?beforeSeq= | afterSeq= (newest first). */
export interface ISeqPageResponse {
  data: IMessage[];
  /** More messages exist further in the requested direction. */
  hasMore: boolean;
}

/** GET /messages/:conversationId/search */
export interface ISearchMessagesResponse {
  data: IMessage[];
  /** Pass back as `cursor` to load older matches; null when there are no more. */
  nextCursor: number | null;
}

/** GET /messages/:conversationId/around (newest first, target included). */
export interface IMessagesAroundResponse {
  data: IMessage[];
  targetSeq: number;
  hasOlder: boolean;
  hasNewer: boolean;
}

export interface IResponseGetMessage {
  message: IMessage;
}

export interface INote {
  id?: string;
  userId: {
    id?: string;
    username: string;
    avatar?: string;
  };
}
