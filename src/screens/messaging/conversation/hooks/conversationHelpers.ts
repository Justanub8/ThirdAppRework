import { IMessage, IMessageReplyPreview } from '~/interfaces';

export const SHOW_SCROLL_BUTTON_OFFSET = 300;
export const PAGE_SIZE = 20;
/** Window loaded around a jumped-to message. */
export const AROUND_SIZE = 30;
/** How long a jumped-to message stays highlighted. */
export const HIGHLIGHT_MS = 1800;
export const MARK_READ_THROTTLE_MS = 1000;
/** Hide a typer if no `typing: true` keepalive arrives within this window. */
/** A sent message with no server echo after this long is marked Failed. */
export const SEND_TIMEOUT_MS = 10000;
export const TYPING_EXPIRE_MS = 5000;

export interface ReadReceiptPayload {
  conversationId: string;
  userId: string;
  lastReadSeq: number;
}

/**
 * Leading + trailing throttle for a "send the latest value" call. The first
 * call fires immediately; further calls within `wait` collapse into one
 * trailing call carrying the most recent value. `flush` sends it right away.
 */
export const createLatestValueThrottle = (
  fn: (value: number) => void,
  wait: number,
) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: number | null = null;
  const fire = () => {
    timer = null;
    if (pending !== null) {
      const value = pending;
      pending = null;
      fn(value);
      timer = setTimeout(fire, wait);
    }
  };
  return {
    call(value: number) {
      if (timer) {
        pending = value;
        return;
      }
      fn(value);
      timer = setTimeout(fire, wait);
    },
    flush() {
      if (timer) clearTimeout(timer);
      timer = null;
      if (pending !== null) {
        const value = pending;
        pending = null;
        fn(value);
      }
    },
  };
};

/** The quote shown in a reply, built locally for an optimistic message. */
export const toReplyPreview = (m: IMessage): IMessageReplyPreview | null =>
  m.id && m.seq
    ? {
        id: m.id,
        seq: m.seq,
        content: m.content,
        status: m.status,
        senderId: m.sender?.id || m.senderId,
        sender: m.sender,
        media: m.media?.slice(0, 1),
      }
    : null;

/** Message list from any of the list endpoints' response shapes. */
export const extractMessages = (body: any): IMessage[] =>
  Array.isArray(body) ? body : body?.items || body?.data || [];

/** Add `incoming` at one end of `prev`, skipping messages already present. */
export const mergeUnique = (
  prev: IMessage[],
  incoming: IMessage[],
  at: 'start' | 'end',
) => {
  const ids = new Set(prev.map(m => m.id).filter(Boolean));
  const fresh = incoming.filter(m => !m.id || !ids.has(m.id));
  if (fresh.length === 0) return prev;
  return at === 'end' ? [...prev, ...fresh] : [...fresh, ...prev];
};

/** Oldest/newest seq in the window (optimistic messages have no seq yet). */
export const getSeqBounds = (list: IMessage[]) => {
  let oldest: number | null = null;
  let newest: number | null = null;
  for (const m of list) {
    if (!m.seq) continue;
    if (oldest === null || m.seq < oldest) oldest = m.seq;
    if (newest === null || m.seq > newest) newest = m.seq;
  }
  return { oldest, newest };
};
