import type { RenderInput, SubtitleFont } from '@/api/renders';

export const SUBTITLE_FONTS = {
  black_han_sans: { label: '검은고딕', family: 'Black Han Sans' },
  do_hyeon: { label: '도현', family: 'Do Hyeon' },
  jua: { label: '주아', family: 'Jua' },
  sunflower: { label: '해바라기', family: 'Sunflower' },
  bagel: { label: '베이글 팻 원', family: 'Bagel Fat One' },
  gowun_dodum: { label: '고운돋움', family: 'Gowun Dodum' },
  nanum_gothic: { label: '나눔고딕', family: 'Nanum Gothic' },
  nanum_myeongjo: { label: '나눔명조', family: 'Nanum Myeongjo' },
} satisfies Record<SubtitleFont, { label: string; family: string }>;

export const TEMPLATE_OPTIONS = [
  { value: 'none', label: '없음', color: 'transparent', title: [], box: '#000000af' },
  {
    value: 'black',
    label: '블랙',
    color: '#000000',
    title: ['#ffffff', '#ffe500'],
    box: '#ffffff7f',
  },
  {
    value: 'white',
    label: '화이트',
    color: '#ffffff',
    title: ['#000000', '#e61e1e'],
    box: '#000000af',
  },
  {
    value: 'navy',
    label: '네이비',
    color: '#14213d',
    title: ['#ffffff', '#ffe500'],
    box: '#ffffff7f',
  },
] as const;

export const SUBTITLE_FONT_FIT: Record<SubtitleFont, number> = {
  black_han_sans: 1,
  do_hyeon: 0.95,
  jua: 0.98,
  sunflower: 0.78,
  bagel: 1.24,
  gowun_dodum: 1.17,
  nanum_gothic: 0.86,
  nanum_myeongjo: 0.91,
};

export type EditOptions = {
  font: SubtitleFont;
  size: number;
  bold: boolean;
  box: boolean;
  template: (typeof TEMPLATE_OPTIONS)[number]['value'];
  title: string;
};

export function isTitleValid({ template, title }: EditOptions) {
  if (template === 'none') return true;
  const lines = title.split('\n');
  return lines.length <= 2 && lines.every((line) => Array.from(line.trim()).length <= 20);
}

export function toRenderOptions(options: EditOptions) {
  return {
    subtitleFont: options.font,
    subtitleSize: options.size,
    subtitleBold: options.bold,
    subtitleBox: options.box,
    shortsTemplate: options.template === 'none' ? null : options.template,
    titleLines:
      options.template === 'none'
        ? []
        : options.title
            .split('\n')
            .slice(0, 2)
            .map((line) => line.trim())
            .filter(Boolean),
  } satisfies Partial<RenderInput>;
}
