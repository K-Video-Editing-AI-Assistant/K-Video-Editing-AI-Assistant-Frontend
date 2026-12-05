import type { Segment } from '@/types/segment';
import type { Subtitle } from '@/types/subtitle';

const KEYWORD_STOPWORDS = new Set(
  '이 그 저 가 은 는 을 를 에 의 도 및 반면 그리고 하지만 그러나 따라서 또한 다만 즉 또'.split(' '),
);

const KEYWORD_PARTICLES = new Set(
  '이 가 은 는 을 를 에 에서 에게 의 도 만 와 과 로 으로 까지 부터 에서는 에는 이나 나'.split(' '),
);

function keywordLength(token: string, keyword: string) {
  if (KEYWORD_STOPWORDS.has(token)) return 0;
  if (token === keyword) return keyword.length;
  return keyword.length >= 2 && /[가-힣]$/.test(keyword) && token.startsWith(keyword)
    && KEYWORD_PARTICLES.has(token.slice(keyword.length)) ? keyword.length : 0;
}

function normalizeKeyword(word: string) {
  return word
    .replace(/^[!?.,~…"'“”‘’()[\]{}:;，。！？]+|[!?.,~…"'“”‘’()[\]{}:;，。！？]+$/g, '')
    .toLowerCase();
}

const decodedAudio = new WeakMap<File, Promise<Float32Array | null>>();

export function readPreviewAudio(file: File) {
  const cached = decodedAudio.get(file);
  if (cached) return cached;
  const audio = (async () => {
    try {
      const context = new OfflineAudioContext(1, 1, 16000);
      const decoded = await context.decodeAudioData(await file.arrayBuffer());
      const mix = new OfflineAudioContext(1, decoded.length, decoded.sampleRate);
      const source = mix.createBufferSource();
      source.buffer = decoded;
      source.connect(mix.destination);
      source.start();
      return (await mix.startRendering()).getChannelData(0);
    } catch {
      return null;
    }
  })();
  decodedAudio.set(file, audio);
  return audio;
}

function wordLevel(audio: Float32Array, start: number, end: number) {
  let squares = 0;
  const first = start * 16;
  const last = Math.min(audio.length, end * 16);
  for (let index = first; index < last; index += 1) squares += audio[index] ** 2;
  const rms = last > first ? Math.sqrt(squares / (last - first)) : 0;
  return 20 * Math.log10(rms * 32768 + 1e-6);
}

export function previewCaptions(
  subtitles: Subtitle[],
  clip: Segment,
  maxChars: number,
  audio: Float32Array | null,
  highlightWords: string[] = [],
) {
  const keywords = highlightWords
    .map((phrase) => phrase.trim().split(/\s+/).map(normalizeKeyword))
    .filter((tokens) => tokens.every(Boolean));
  const clipStart = Math.round(clip.start * 1000);
  const clipEnd = Math.round(clip.end * 1000);
  const captions = subtitles.flatMap((subtitle) => {
    const start = Math.max(clipStart, Math.round(subtitle.start * 1000));
    const end = Math.min(clipEnd, Math.round(subtitle.end * 1000));
    const words = subtitle.text.trim().split(/\s+/).filter(Boolean);
    if (end <= start || words.length === 0) return [];

    const tokens = words.map(normalizeKeyword);
    const highlighted = new Map<number, number>();
    for (const [start] of tokens.entries()) {
      for (const keyword of keywords) {
        const lengths = keyword.map((token, offset) => keywordLength(tokens[start + offset] ?? '', token));
        if (!lengths.every(Boolean)) continue;
        lengths.forEach((length, offset) => {
          const index = start + offset;
          highlighted.set(index, Math.max(highlighted.get(index) ?? 0, length));
        });
      }
    }

    const lengths = words.map((word) => Array.from(word).length);
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const lines = [];
    let used = 0;
    let firstChar = 0;
    let lineLength = 0;
    let lineWords: { text: string; highlighted: number; highlightStart: number; level: number }[] = [];
    const wordTime = (chars: number) => start + Math.floor(((end - start) * chars) / total);
    const timestamp = (chars: number) =>
      (clipStart + Math.floor((wordTime(chars) - clipStart) / 10) * 10) / 1000;
    const finishLine = () => {
      lines.push({ subtitle, start: timestamp(firstChar), end: timestamp(used), words: lineWords });
      firstChar = used;
      lineWords = [];
      lineLength = 0;
    };
    for (const [index, word] of words.entries()) {
      const length = lengths[index];
      if (lineWords.length && lineLength + length > maxChars) finishLine();
      lineWords.push({
        text: word.replaceAll('\\', '＼').replaceAll('{', '(').replaceAll('}', ')'),
        highlighted: highlighted.get(index) ?? 0,
        highlightStart: word.toLowerCase().indexOf(tokens[index]),
        level: audio ? wordLevel(audio, wordTime(used), wordTime(used + length)) : 0,
      });
      lineLength += length + 1;
      used += length;
    }
    finishLine();
    return lines;
  });

  const levels = captions
    .flatMap(({ words }) => words.map(({ level }) => level))
    .sort((a, b) => a - b);
  const middle = Math.floor(levels.length / 2);
  const median = levels.length % 2 ? levels[middle] : (levels[middle - 1] + levels[middle]) / 2;
  return captions.map(({ words, ...line }) => ({
    ...line,
    words: words.map(({ text, highlighted, highlightStart, level }) => {
      const relativeLevel = level - median;
      let opacity = 1;
      if (audio && levels.length >= 3) {
        if (relativeLevel <= -8) opacity = 159 / 255;
        else if (relativeLevel < 5) opacity = 223 / 255;
      }
      return { text, opacity, highlightStart, highlightLength: highlighted };
    }),
  }));
}
