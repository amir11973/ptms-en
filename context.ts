import * as React from 'react';
import { i18nStrings, type Language, type TranslationKey } from './pages';

export const LocalizationContext = React.createContext({
  language: 'en' as Language,
  t: (key: TranslationKey, params?: Record<string, any>): string => key as string,
});

export const LocalizationProvider = ({ children }: { children: React.ReactNode }): React.ReactElement => {
  const language: Language = 'en';

  React.useEffect(() => {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  }, []);

  const t = React.useCallback((key: TranslationKey, params?: Record<string, any>): string => {
    let str = i18nStrings['en'][key] || key as string;
    if (params) {
      Object.keys(params).forEach(pKey => {
        str = str.replace(`{{${pKey}}}`, params[pKey]);
      });
    }
    return str as string;
  }, []);
  
  const value = React.useMemo(() => ({ language, t }), [language, t]);

  return React.createElement(LocalizationContext.Provider, { value: value }, children);
};
