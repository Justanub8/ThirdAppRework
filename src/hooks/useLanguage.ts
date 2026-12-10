import { useTranslation } from 'react-i18next';
import { Language, setLanguage } from '~/locales/i18n';

/** Current UI language and a setter that persists the choice. */
export const useLanguage = () => {
  const { i18n } = useTranslation();
  const language: Language = i18n.language === 'en' ? 'en' : 'vi';
  return { language, setLanguage };
};
