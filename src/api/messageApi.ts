import axiosInstance from '~/services/axiosClient';
import {
  IMessage,
  IMessagesAroundResponse,
  ISearchMessagesResponse,
  ISeqPageResponse,
  MessageStatus,
} from '~/interfaces';
import { PaginatedResponse } from '~/api/api';

export interface SendMessagePayload {
  conversationId: string;
  content?: string;
  mediaId?: string[];
  replyToId?: string;
}

export const messageApi = {
  getMessages: (
    conversationId: string,
    page: number = 1,
    limit: number = 20,
    status?: MessageStatus,
  ) => {
    const params: Record<string, any> = { page, limit };
    if (status) params.status = status;
    return axiosInstance.get<PaginatedResponse<IMessage>>(
      `/messages/${conversationId}`,
      { params },
    );
  },

  /** Messages older than `beforeSeq`, newest first. */
  getMessagesBefore: (
    conversationId: string,
    beforeSeq: number,
    limit: number = 20,
  ) =>
    axiosInstance.get<ISeqPageResponse>(`/messages/${conversationId}`, {
      params: { beforeSeq, limit },
    }),

  /** Messages newer than `afterSeq`, newest first. */
  getMessagesAfter: (
    conversationId: string,
    afterSeq: number,
    limit: number = 20,
  ) =>
    axiosInstance.get<ISeqPageResponse>(`/messages/${conversationId}`, {
      params: { afterSeq, limit },
    }),

  getPinnedMessages: (
    conversationId: string,
    page: number = 1,
    limit: number = 20,
  ) => messageApi.getMessages(conversationId, page, limit, 'Pinned'),

  /**
   * Case/accent-insensitive search in one conversation, newest match first.
   * Pass React Query's `signal` so a stale search is aborted when the term changes.
   */
  searchMessages: (
    conversationId: string,
    q: string,
    cursor?: number | null,
    limit: number = 20,
    signal?: AbortSignal,
  ) =>
    axiosInstance.get<ISearchMessagesResponse>(
      `/messages/${conversationId}/search`,
      {
        params: { q, limit, ...(cursor ? { cursor } : {}) },
        signal,
      },
    ),

  /** A window of messages centered on `seq`, for jumping to an old message. */
  getMessagesAround: (
    conversationId: string,
    seq: number,
    limit: number = 30,
  ) =>
    axiosInstance.get<IMessagesAroundResponse>(
      `/messages/${conversationId}/around`,
      { params: { seq, limit } },
    ),

  sendMessage: ({
    conversationId,
    content,
    mediaId,
    replyToId,
  }: SendMessagePayload) =>
    axiosInstance.post<{ message: string; data: IMessage }>('/messages', {
      content,
      mediaId,
      conversationId,
      replyToId,
    }),

  editMessage: ({
    messageId,
    content,
    status = 'Edited',
  }: {
    messageId: string;
    content?: string | null;
    status?: MessageStatus;
  }) =>
    axiosInstance.put<{ message: string; data: IMessage }>(
      `/messages/${messageId}`,
      { content, status },
    ),

  pinMessage: ({
    messageId,
    status = 'Pinned',
  }: {
    messageId: string;
    status?: MessageStatus;
  }) =>
    axiosInstance.put<{ message: string; data: IMessage }>(
      `/messages/${messageId}`,
      { status },
    ),

  deleteMessage: (messageId: string) =>
    axiosInstance.put<{ message: string; data: IMessage }>(
      `/messages/${messageId}`,
      { status: 'Deleted' },
    ),
};
