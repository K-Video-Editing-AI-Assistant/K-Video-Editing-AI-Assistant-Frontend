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
  { value: 'none', label: '없음', color: 'transparent' },
  { value: 'black', label: '블랙', color: '#111111' },
  { value: 'white', label: '화이트', color: '#f8f8f8' },
  { value: 'navy', label: '네이비', color: '#123451' },
] as const;

export type EditOptions = {
  font: SubtitleFont;
  size: number;
  bold: boolean;
  box: boolean;
  template: (typeof TEMPLATE_OPTIONS)[number]['value'];
  titleLines: [string, string];
};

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
        : options.titleLines.map((line) => line.trim()).filter(Boolean),
  } satisfies Partial<RenderInput>;
}
