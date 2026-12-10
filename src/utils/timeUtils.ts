import { t } from '~/locales/i18n';

export const timeAgo = (
  createdAt?: Date | string | number | null,
  justNow: string = t('common.time.justNow'),
): string => {
  if (!createdAt) return '';
  const now = Date.now();
  const created = new Date(createdAt).getTime();
  if (isNaN(created)) return '';
  const diffMs = now - created;
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return justNow;
  if (diffSec < 3600)
    return t('common.time.minutesAgo', { count: Math.floor(diffSec / 60) });
  if (diffSec < 86400)
    return t('common.time.hoursAgo', { count: Math.floor(diffSec / 3600) });
  return t('common.time.daysAgo', { count: Math.floor(diffSec / 86400) });
};

export const getRemainingTime = (expiresAt: Date) => {
  const now = Date.now();
  const expireTime = new Date(expiresAt).getTime();
  const remainingMs = expireTime - now;

  if (remainingMs <= 0) return null;

  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  return { hours, minutes };
};
