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

export const SUBTITLE_BOLD_FONTS: ReadonlySet<SubtitleFont> = new Set([
  'sunflower',
  'nanum_gothic',
  'nanum_myeongjo',
]);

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

export type TitleColor = `#${string}`;

export type EditOptions = {
  font: SubtitleFont;
  size: number;
  bold: boolean;
  box: boolean;
  template: (typeof TEMPLATE_OPTIONS)[number]['value'];
  title: string;
  templateColor?: TitleColor;
  titleColors?: (TitleColor | undefined)[];
};

export function updateTitle(options: EditOptions, title: string): EditOptions {
  const previous = options.title;
  if (!options.titleColors || previous === title) return { ...options, title };

  let start = 0;
  const shortLength = Math.min(previous.length, title.length);
  while (start < shortLength && previous[start] === title[start]) start += 1;

  let oldEnd = previous.length;
  let newEnd = title.length;
  while (oldEnd > start && newEnd > start && previous[oldEnd - 1] === title[newEnd - 1]) {
    oldEnd -= 1;
    newEnd -= 1;
  }

  const titleColors = Array.from({ length: title.length }, (_, index) => {
    if (index < start) return options.titleColors?.[index];
    if (index >= newEnd) return options.titleColors?.[oldEnd + index - newEnd];
    return undefined;
  });
  return { ...options, title, titleColors };
}

export function previewTitleLines({ title, titleColors }: EditOptions, editing = false) {
  let offset = 0;
  return title
    .split('\n')
    .slice(0, editing ? undefined : 2)
    .flatMap((line) => {
      const text = editing ? line : line.trim();
      let index = editing ? offset : offset + line.length - line.trimStart().length;
      offset += line.length + 1;
      if (!text && !editing) return [];

      const runs: { text: string; color?: TitleColor }[] = [];
      for (const character of text) {
        const color = titleColors?.[index];
        const last = runs.at(-1);
        if (last && last.color === color) last.text += character;
        else runs.push({ text: character, color });
        index += character.length;
      }
      return [runs];
    });
}

export const TITLE_LINE_LIMIT = 80;

export function titleFontSize(title: string) {
  const longest = Math.max(1, ...title.split('\n').map((line) => Array.from(line.trim()).length));
  return Math.min(72, Math.floor(680 / longest));
}

export function formatRecommendedTitle(title: string) {
  const characters = Array.from(title.trim().replace(/\s+/g, ' '));
  if (characters.length < 2) return characters.join('');

  const midpoint = Math.floor(characters.length / 2);
  const earliest = Math.max(1, characters.length - TITLE_LINE_LIMIT);
  const latest = Math.min(TITLE_LINE_LIMIT, characters.length - 1);
  let splitAt = Math.max(earliest, Math.min(midpoint, latest));
  if (earliest > latest) splitAt = midpoint;
  let nearestSpace = Number.POSITIVE_INFINITY;

  for (let index = earliest; index <= latest; index += 1) {
    const distance = Math.abs(index - midpoint);
    if (characters[index] === ' ' && distance < nearestSpace) {
      splitAt = index;
      nearestSpace = distance;
    }
  }

  const firstLine = characters.slice(0, splitAt).join('').trimEnd();
  const secondLine = characters.slice(splitAt).join('').trimStart();
  return `${firstLine}\n${secondLine}`;
}

export function isTitleValid({ template, title }: EditOptions) {
  if (template === 'none') return true;
  const lines = title.split('\n');
  return (
    lines.length <= 2 && lines.every((line) => Array.from(line.trim()).length <= TITLE_LINE_LIMIT)
  );
}

export function toRenderOptions(options: EditOptions) {
  const lines = options.template === 'none' ? [] : previewTitleLines(options);
  return {
    subtitleFont: options.font,
    subtitleSize: options.size,
    subtitleBold: SUBTITLE_BOLD_FONTS.has(options.font) && options.bold,
    subtitleBox: options.box,
    shortsTemplate: options.template === 'none' ? null : options.template,
    templateColor: options.template === 'none' ? undefined : options.templateColor,
    titleLines: lines.map((line) => line.map(({ text }) => text).join('')),
    titleLineRuns: lines.some((line) => line.some(({ color }) => color)) ? lines : undefined,
  } satisfies Partial<RenderInput>;
}
