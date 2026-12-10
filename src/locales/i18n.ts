import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { createMMKV } from 'react-native-mmkv';
import vi from '~/locales/vi';
import en from '~/locales/en';

export type Language = 'vi' | 'en';
export const LANGUAGES: Language[] = ['vi', 'en'];
export const DEFAULT_LANGUAGE: Language = 'vi';

export const resources = {
  vi: { app: vi },
  en: { app: en },
} as const;
export const defaultNS = 'app';

const storage = createMMKV({ id: 'app-language' });
const LANGUAGE_KEY = 'language';

const isLanguage = (value?: string): value is Language =>
  LANGUAGES.includes(value as Language);

const getSavedLanguage = (): Language => {
  const saved = storage.getString(LANGUAGE_KEY);
  return isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
};

i18n.use(initReactI18next).init({
  defaultNS,
  resources,
  nsSeparator: ':',
  fallbackLng: DEFAULT_LANGUAGE,
  lng: getSavedLanguage(),
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

/** Switch the UI language and remember it for the next launch. */
export const setLanguage = async (language: Language) => {
  storage.set(LANGUAGE_KEY, language);
  await i18n.changeLanguage(language);
};

/** Translate outside React components (utils, hooks, alerts). */
export const t = i18n.t.bind(i18n);

export default i18n;
