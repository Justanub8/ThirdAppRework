import emojiRegex from 'emoji-regex';
import { isVideoMedia } from './mediaUtils';
import { t } from '~/locales/i18n';

// emoji-regex compiles a very large pattern: build it once, not per call
// (this runs for every text message as the chat renders).
const emojiRegexFn =
  typeof emojiRegex === 'function'
    ? emojiRegex
    : (emojiRegex as unknown as { default?: () => RegExp })?.default;
const EMOJI_REGEX: RegExp | null = emojiRegexFn ? emojiRegexFn() : null;

export const isEmojiOnlyText = (text: string): boolean => {
  if (!text || text.trim().length === 0) return false;
  if (!EMOJI_REGEX) return false;
  // String.replace with a /g regex always starts from index 0, so sharing
  // the instance is safe.
  const withoutEmoji = text.replace(EMOJI_REGEX, '').trim();
  return withoutEmoji.length === 0;
};

/** Lowercase and strip Vietnamese diacritics from one character ("Ắ" → "a", "đ" → "d"). */
const foldChar = (ch: string): string =>
  ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

export interface TextSegment {
  text: string;
  match: boolean;
}

/**
 * Split `text` into matching / non-matching segments for `query`, ignoring
 * case and accents the same way the server search does (Postgres unaccent +
 * ILIKE), so "tin nhan" highlights "Tin nhắn".
 */
export const splitByMatch = (text: string, query: string): TextSegment[] => {
  const needle = Array.from(query.trim()).map(foldChar).join('');
  if (!text || !needle) return [{ text: text || '', match: false }];

  // Folded text plus, for each folded char, the index of its source char.
  let folded = '';
  const sourceIndex: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const f = foldChar(text[i]);
    for (let k = 0; k < f.length; k++) {
      folded += f[k];
      sourceIndex.push(i);
    }
  }

  const segments: TextSegment[] = [];
  let cursor = 0; // position in `text` already emitted
  let from = 0;
  while (from <= folded.length - needle.length) {
    const hit = folded.indexOf(needle, from);
    if (hit === -1) break;
    const start = sourceIndex[hit];
    let end = sourceIndex[hit + needle.length - 1] + 1;
    // Include trailing combining marks of the last matched character.
    while (end < text.length && foldChar(text[end]) === '') end++;
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), match: false });
    }
    segments.push({ text: text.slice(start, end), match: true });
    cursor = end;
    from = hit + needle.length;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }
  return segments;
};

/** One-line preview of a message for reply bars / quotes: text, else "Ảnh"/"Video". */
export const getMessagePreviewText = (
  message?: {
    content?: string | null;
    status?: string;
    media?: Array<{ type?: string; url?: string }>;
  } | null,
): string => {
  if (!message) return t('feed.message.missing');
  if (message.status === 'Deleted') return t('feed.message.deleted');
  const text = message.content?.trim();
  if (text) return text;
  const first = message.media?.[0];
  if (first)
    return isVideoMedia(first)
      ? t('feed.message.video')
      : t('feed.message.image');
  return '';
};
