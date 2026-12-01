import { gql } from '@apollo/client';

export type GuideLanguage = 'vi' | 'en';
export interface Chapter {
  id: number;
  gameVersion: string;
  language: GuideLanguage;
  chapterTitle: string;
  description: string | null;
  coverImage: string | null;
  content: string;
  order: number;
}

export const GET_WALKTHROUGHS = gql`
  query GetWalkthroughs($gameVersion: String!, $language: String!) {
    getWalkthroughs(gameVersion: $gameVersion, language: $language) {
      id gameVersion chapterTitle description coverImage content order language
    }
  }
`;

export const guideArt: Record<string, readonly [number, string]> = {
  red: [6, 'charizard'], firered: [6, 'charizard'], blue: [9, 'blastoise'], leafgreen: [3, 'venusaur'],
  yellow: [25, 'pikachu'], gold: [250, 'ho-oh'], heartgold: [250, 'ho-oh'], silver: [249, 'lugia'], soulsilver: [249, 'lugia'],
  crystal: [245, 'suicune'], ruby: [383, 'groudon'], 'omega-ruby': [383, 'groudon'], sapphire: [382, 'kyogre'],
  'alpha-sapphire': [382, 'kyogre'], emerald: [384, 'rayquaza'], diamond: [483, 'dialga'], pearl: [484, 'palkia'],
  'brilliant-diamond': [483, 'dialga'], 'shining-pearl': [484, 'palkia'], platinum: [487, 'giratina-altered'],
  black: [643, 'reshiram'], white: [644, 'zekrom'], x: [716, 'xerneas'], y: [717, 'yveltal'],
  sun: [791, 'solgaleo'], moon: [792, 'lunala'], 'lets-go-pikachu': [25, 'pikachu'], 'lets-go-eevee': [133, 'eevee'],
  'legends-arceus': [493, 'arceus'], sword: [888, 'zacian'], shield: [889, 'zamazenta'],
  scarlet: [1007, 'koraidon'], violet: [1008, 'miraidon'],
};

export const sortChapters = (chapters: Chapter[]) => [...chapters].sort((a, b) => a.order - b.order || a.id - b.id);

export function safeGuideUrl(input: string | null | undefined, kind: 'link' | 'image'): string | null {
  const value = input?.trim();
  if (!value || /[\u0000-\u0020\u007f\\]/.test(value)) return null;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (kind === 'link' && value.startsWith('#')) return value;
  try {
    const url = new URL(value);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return value;
    if (kind === 'link' && ['mailto:', 'tel:'].includes(url.protocol)) return value;
  } catch {
    return null;
  }
  return null;
}

export const guideText = {
  en: {
    guide: 'Adventure guide', game: 'Game version', language: 'Article language', generation: 'Generation',
    intro: 'Follow the adventure chapter by chapter in', chapter: 'Chapter', chapters: 'Chapters', find: 'Search chapters',
    contents: 'On this page', progress: 'Reading progress', previous: 'Previous chapter', next: 'Next chapter',
    top: 'Back to top', focus: 'Focused reading', font: 'Text size', small: 'Small', standard: 'Standard', large: 'Large',
    loading: 'Loading chapters…', failed: 'Could not load this guide.', empty: 'No chapters are published in this language for this game.',
    retry: 'Try again', other: 'Switch language', history: 'Recently read', close: 'Close chapters', cms: 'Edit guides',
    noMatch: 'No chapters match your search.', noSections: 'This chapter has no section headings.', table: 'Article table', cover: 'Chapter cover',
    tip: 'Trainer tip', note: 'Important note', warning: 'Warning',
  },
  vi: {
    guide: 'Cẩm nang phiêu lưu', game: 'Phiên bản game', language: 'Ngôn ngữ bài viết', generation: 'Thế hệ',
    intro: 'Theo dõi hành trình qua từng chương tại', chapter: 'Chương', chapters: 'Danh sách chương', find: 'Tìm chương',
    contents: 'Trong chương này', progress: 'Tiến độ đọc', previous: 'Chương trước', next: 'Chương tiếp',
    top: 'Về đầu trang', focus: 'Chế độ đọc tập trung', font: 'Cỡ chữ', small: 'Nhỏ', standard: 'Tiêu chuẩn', large: 'Lớn',
    loading: 'Đang tải danh sách chương…', failed: 'Không tải được cẩm nang.', empty: 'Phiên bản game này chưa có chương bằng ngôn ngữ đang chọn.',
    retry: 'Thử lại', other: 'Đổi ngôn ngữ', history: 'Đã đọc gần đây', close: 'Đóng danh sách chương', cms: 'Biên tập cẩm nang',
    noMatch: 'Không có chương khớp với tìm kiếm.', noSections: 'Chương này chưa có tiêu đề mục.', table: 'Bảng trong bài viết', cover: 'Ảnh bìa chương',
    tip: 'Mẹo cho huấn luyện viên', note: 'Lưu ý quan trọng', warning: 'Cảnh báo',
  },
} as const;

export function readPreference<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; }
  catch { return fallback; }
}

export function writePreference(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The reading session still works with storage disabled. */ }
}
