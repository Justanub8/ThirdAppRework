import { LinkifyIt } from 'linkify-it';

// Web links only: http(s)://…, www.…, and bare domains like example.com.
// Emails, mailto:, ftp: and protocol-relative (//host) links are disabled;
// phone numbers are never detected by linkify-it.
const linkify = new LinkifyIt({
  fuzzyLink: true, // off by default in linkify-it v6
  fuzzyEmail: false,
  fuzzyIP: false,
})
  .add('mailto:', null)
  .add('ftp:', null)
  .add('//', null);

export type TextPart = { text: string; url?: string };

const SAFE_SCHEME = /^https?:\/\//i;

/** Splits text into plain and link parts, in order. */
export const splitLinks = (input: string): TextPart[] => {
  if (!input) return [{ text: input }];

  const matches = linkify.match(input);
  if (!matches) return [{ text: input }];

  const parts: TextPart[] = [];
  let last = 0;
  for (const m of matches) {
    // linkify adds http:// to bare domains; prefer https for those.
    const url = m.schema === '' ? `https://${m.raw}` : m.url;
    if (!SAFE_SCHEME.test(url)) continue;
    if (m.index > last) parts.push({ text: input.slice(last, m.index) });
    parts.push({ text: m.raw, url });
    last = m.lastIndex;
  }
  if (last < input.length) parts.push({ text: input.slice(last) });
  return parts;
};
