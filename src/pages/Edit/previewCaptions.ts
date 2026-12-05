import type { Segment } from '@/types/segment';
import type { Subtitle } from '@/types/subtitle';

const EMPHASIS_PREFIX = [
  '대박',
  '진짜',
  '완전',
  '최고',
  '정말',
  '엄청',
  '미쳤',
  '역대급',
  '레전드',
  '최악',
  '충격',
  '소름',
  '감동',
  '놀라',
  '신기',
  '인생',
  '무조건',
  '절대',
  '강추',
  '꿀팁',
  '필수',
  '짱',
  '장난아니',
  '어마어마',
  '실화',
];
const EMPHASIS_EXACT = new Set(['와', '우와', '헐', '오', '세상에', '어머', '대애박']);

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
) {
  const clipStart = Math.round(clip.start * 1000);
  const clipEnd = Math.round(clip.end * 1000);
  const captions = subtitles.flatMap((subtitle) => {
    const start = Math.max(clipStart, Math.round(subtitle.start * 1000));
    const end = Math.min(clipEnd, Math.round(subtitle.end * 1000));
    const words = subtitle.text.trim().split(/\s+/).filter(Boolean);
    if (end <= start || words.length === 0) return [];

    const lengths = words.map((word) => Array.from(word).length);
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const lines = [];
    let used = 0;
    let firstChar = 0;
    let lineLength = 0;
    let lineWords: { text: string; lexical: boolean; level: number }[] = [];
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
      const core = word.replace(/^[!?.,~…"']+|[!?.,~…"']+$/g, '');
      lineWords.push({
        text: word.replaceAll('\\', '＼').replaceAll('{', '(').replaceAll('}', ')'),
        lexical:
          word.endsWith('!') ||
          EMPHASIS_EXACT.has(core) ||
          EMPHASIS_PREFIX.some((prefix) => core.startsWith(prefix)),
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
  return captions.map(({ words, ...line }) => {
    const average = words.reduce((sum, { level }) => sum + level - median, 0) / words.length;
    const quiet = audio !== null && average <= -8;
    const loud = audio !== null && average >= 5;
    const emphasis = words
      .map((word, index) => ({ ...word, index }))
      .filter(({ lexical, level }) => lexical || (audio !== null && level - median >= 5))
      .sort((a, b) => Number(b.lexical) - Number(a.lexical) || b.level - a.level)
      .slice(0, 2);
    return {
      ...line,
      quiet,
      words: words.map(({ text }, index) => {
        const highlighted = !quiet && emphasis.some((word) => word.index === index);
        return {
          text,
          size: quiet ? 65 : highlighted ? 140 : loud ? 115 : 100,
          color: quiet ? '#a8c4e0' : highlighted ? '#ff4d2e' : '#fff',
        };
      }),
    };
  });
}
