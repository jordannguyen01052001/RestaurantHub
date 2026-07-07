const vi = {
  common: {
    loading: 'Đang tải...',
  },
};

export type Language = 'vi' | 'en';
export type Dictionary = typeof vi;

const en: Dictionary = {
  common: {
    loading: 'Loading...',
  },
};

export const dictionaries: Record<Language, Dictionary> = { vi, en };
