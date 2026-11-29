import type { RenderInput, TimeRange } from '@/api/renders';
import type { Subtitle } from '@/types/subtitle';
import type { EditOptions } from './editOptions';

export function renderSubtitleStyle({ bold, box }: EditOptions) {
  // The server supports one preset at a time. Preserve bold if both controls are enabled.
  if (bold) return 'bold';
  return box ? 'box' : 'basic';
}

export function toRenderSubtitles(
  clips: TimeRange[],
  subtitles: Subtitle[],
): NonNullable<RenderInput['subtitles']> {
  let offsetMs = 0;
  return clips.flatMap((clip) => {
    const clipStart = Math.round(clip.startSeconds * 1000);
    const clipEnd = Math.round(clip.endSeconds * 1000);
    const clippedSubtitles = subtitles.flatMap((subtitle) => {
      const start = Math.max(clipStart, Math.round(subtitle.start * 1000));
      const end = Math.min(clipEnd, Math.round(subtitle.end * 1000));
      if (end <= start || !subtitle.text.trim()) return [];

      return [
        {
          startSeconds: (offsetMs + start - clipStart) / 1000,
          endSeconds: (offsetMs + end - clipStart) / 1000,
          text: subtitle.text,
        },
      ];
    });
    offsetMs += clipEnd - clipStart;
    return clippedSubtitles;
  });
}
