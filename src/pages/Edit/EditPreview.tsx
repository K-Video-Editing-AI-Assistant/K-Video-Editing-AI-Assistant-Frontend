import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Segment } from '@/types/segment';
import type { Subtitle } from '@/types/subtitle';
import { formatDuration } from '@/utils/formatDuration';
import {
  SUBTITLE_FONTS,
  SUBTITLE_FONT_FIT,
  TEMPLATE_OPTIONS,
  toRenderOptions,
  type EditOptions,
} from './editOptions';

import { previewCaptions, readPreviewAudio } from './previewCaptions';

type EditPreviewProps = {
  file: File;
  segment: Segment;
  options: EditOptions;
  subtitles: Subtitle[];
  onEditSubtitle: (id: string, text: string) => void;
};

export default function EditPreview({
  file,
  segment,
  options,
  subtitles,
  onEditSubtitle,
}: EditPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { start: clipStart, end: clipEnd } = segment;
  const duration = clipEnd - clipStart;
  const [time, setTime] = useState(clipStart);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const elapsed = Math.max(0, Math.min(duration, time - clipStart));
  const [draft, setDraft] = useState<{ id: string; text: string }>();
  const [audio, setAudio] = useState<Float32Array | null>(null);
  const { titleLines, subtitleFont, subtitleBold, subtitleBox, subtitleSize, shortsTemplate } =
    toRenderOptions(options);
  const vertical = shortsTemplate !== null;
  const template = TEMPLATE_OPTIONS.find(({ value }) => value === options.template);
  const width = vertical ? 720 : 640;
  const scale = vertical ? 1.65 : 1;
  const captions = useMemo(
    () =>
      previewCaptions(
        subtitles,
        segment,
        Math.max(4, Math.floor(((vertical ? 13 : 16) * 28) / subtitleSize)),
        audio,
      ),
    [subtitles, segment, vertical, subtitleSize, audio],
  );
  const cue = captions.find(({ start, end }) => start <= time && time < end);
  const subtitle = draft
    ? subtitles.find(({ id }) => id === draft.id)
    : (cue?.subtitle ??
      subtitles.find(({ start, end, text }) => !text.trim() && start <= time && time < end));

  const hasSubtitles = subtitles.length > 0;
  useEffect(() => {
    if (!hasSubtitles) return;
    let active = true;
    void readPreviewAudio(file).then((samples) => {
      if (active) setAudio(samples);
    });
    return () => {
      active = false;
    };
  }, [file, hasSubtitles]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const url = URL.createObjectURL(file);
    video.src = `${url}#t=${clipStart},${clipEnd}`;
    return () => URL.revokeObjectURL(url);
  }, [file, clipStart, clipEnd]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let frame = 0;
    const syncTime = () => {
      if (video.currentTime >= clipEnd) {
        video.pause();
        if (video.currentTime > clipEnd) video.currentTime = clipEnd;
      }
      setTime(Math.max(clipStart, Math.min(clipEnd, video.currentTime)));
    };
    const update = () => {
      syncTime();
      if (!video.paused) frame = requestAnimationFrame(update);
    };
    const stop = () => cancelAnimationFrame(frame);
    const start = () => {
      stop();
      update();
    };
    video.addEventListener('play', start);
    video.addEventListener('pause', stop);
    video.addEventListener('timeupdate', syncTime);
    return () => {
      stop();
      video.removeEventListener('play', start);
      video.removeEventListener('pause', stop);
      video.removeEventListener('timeupdate', syncTime);
    };
  }, [clipStart, clipEnd]);

  const seek = (offset: number) => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    const target = Math.max(clipStart, Math.min(clipEnd, clipStart + offset));
    video.currentTime = target;
    setTime(target);
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    if (video.currentTime < clipStart || video.currentTime >= clipEnd) seek(0);
    void video.play().catch(() => setIsPlaying(false));
  };

  const units = (px: number) => `${(px / width) * 100}cqw`;
  const outline = ((3 * subtitleSize) / 28) * scale;
  const subtitleStyle = {
    fontFamily: `"${SUBTITLE_FONTS[subtitleFont].family}", var(--font-sans)`,
    fontSize: units(Math.round(subtitleSize * SUBTITLE_FONT_FIT[subtitleFont] * scale)),
    fontWeight: subtitleBold ? 700 : 400,
    opacity: cue
      ? Math.max(
          0,
          Math.min(
            1,
            (time - cue.start) / (cue.quiet ? 0.2 : 0.15),
            (cue.end - time) / (cue.quiet ? 0.12 : 0.1),
          ),
        ) * (cue.quiet ? 159 / 255 : 1)
      : 1,
  };

  return (
    <>
      <section
        aria-label='미리보기'
        className='video-frame video-frame-edit relative flex items-center justify-center overflow-hidden rounded-[20px] border border-divider bg-surface px-3 pt-10 pb-3'
      >
        <div className='pointer-events-none absolute top-4 left-5 z-10 text-xs'>
          <p className='font-bold text-muted'>미리보기</p>
          {subtitle && (
            <p className='mt-1 text-subtle'>
              <span aria-hidden='true' className='mr-1 text-accent'>
                ✎
              </span>
              {draft ? '자막 수정 중' : '자막을 눌러 수정'}
            </p>
          )}
        </div>
        <div
          className={clsx(
            '@container relative max-h-full max-w-full overflow-hidden',
            vertical ? 'aspect-[9/16] h-full shadow-xl' : 'aspect-video h-full',
          )}
          style={vertical ? { backgroundColor: template?.color } : undefined}
        >
          {vertical &&
            titleLines.map((line, index) => (
              <span
                key={index}
                className='pointer-events-none absolute inset-x-0 z-10 text-center leading-none whitespace-nowrap'
                style={{
                  top: `${([245, 330][index] / 1280) * 100}%`,
                  fontFamily: '"Black Han Sans", var(--font-sans)',
                  fontSize: units(72),
                  color: template?.title[index],
                  WebkitTextStroke: `${units(2)} ${template?.color}`,
                  paintOrder: 'stroke fill',
                }}
              >
                {line}
              </span>
            ))}
          <video
            ref={videoRef}
            playsInline
            preload='metadata'
            aria-label='선택 구간 영상 미리보기'
            className='absolute inset-0 h-full w-full object-contain'
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              video.currentTime = clipStart;
              setTime(clipStart);
              setIsReady(true);
            }}
            onEmptied={() => setIsReady(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
          {subtitle && (
            <div
              className='absolute z-10 text-center'
              style={{
                insetInline: units(20),
                ...(vertical ? { top: '68.125%' } : { bottom: '5%' }),
              }}
            >
              {draft ? (
                <form
                  className='mx-auto flex w-full max-w-sm flex-wrap justify-end gap-1 rounded-lg border border-accent bg-surface p-2'
                  onSubmit={(event) => {
                    event.preventDefault();
                    onEditSubtitle(draft.id, draft.text.trim());
                    setDraft(undefined);
                  }}
                >
                  <input
                    maxLength={2000}
                    ref={(input) => input?.focus()}
                    aria-label='자막 문구'
                    className='w-full min-w-0 rounded border border-divider bg-bg px-2 py-1 text-sm focus:border-accent focus:outline-none'
                    value={draft.text}
                    onChange={(event) => setDraft({ ...draft, text: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setDraft(undefined);
                    }}
                  />
                  <span className='mr-auto text-[10px] text-muted'>Enter 저장 · Esc 취소</span>
                  <button
                    type='button'
                    className='px-1 text-xs'
                    onClick={() => setDraft(undefined)}
                  >
                    취소
                  </button>
                  <button type='submit' className='px-1 text-xs text-accent'>
                    적용
                  </button>
                </form>
              ) : (
                <button
                  type='button'
                  aria-label={`자막 수정: ${subtitle.text || '빈 자막'}`}
                  className={clsx(
                    'max-w-full cursor-pointer leading-tight wrap-break-word text-white hover:outline hover:outline-accent focus-visible:outline-accent',
                  )}
                  style={{
                    ...subtitleStyle,
                    backgroundColor: subtitleBox ? template?.box : undefined,
                    padding: subtitleBox ? units(outline) : undefined,
                    WebkitTextStroke: `${units(outline * 2)} #151515`,
                    paintOrder: 'stroke fill',
                    textShadow: `0 ${units(outline / 2)} ${units(outline)} #0009`,
                  }}
                  onClick={() => {
                    videoRef.current?.pause();
                    setDraft({ id: subtitle.id, text: subtitle.text });
                  }}
                >
                  {cue
                    ? cue.words.map(({ text, size, color }, index) => {
                        const initialSize = cue.quiet ? size : Math.floor(size * 0.92);
                        const elapsed = Math.max(0, Math.min(1, (time - cue.start) / 0.18));
                        return (
                          <span key={index}>
                            {index > 0 && ' '}
                            <span
                              style={{
                                color,
                                fontSize: `${initialSize + (size - initialSize) * elapsed}%`,
                              }}
                            >
                              {text}
                            </span>
                          </span>
                        );
                      })
                    : '✎'}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
      <div className='mt-2 flex items-center gap-3 rounded-xl border border-divider bg-surface px-3 py-2'>
        <button
          type='button'
          disabled={!isReady}
          aria-label={isPlaying ? '일시정지' : '재생'}
          onClick={togglePlayback}
          className='size-8 shrink-0 rounded-lg bg-raised text-xs hover:text-accent disabled:opacity-50'
        >
          <span aria-hidden='true'>{isPlaying ? '❚❚' : '▶'}</span>
        </button>
        <input
          type='range'
          min={0}
          max={duration}
          step='any'
          value={elapsed}
          disabled={!isReady}
          aria-label='선택 구간 재생 위치'
          aria-valuetext={`${formatDuration(elapsed)} / ${formatDuration(duration)}`}
          onChange={(event) => seek(event.currentTarget.valueAsNumber)}
          className='min-w-0 flex-1 cursor-pointer accent-accent disabled:opacity-50'
        />
        <span className='shrink-0 text-xs text-muted tabular-nums'>
          {formatDuration(elapsed)} / {formatDuration(duration)}
        </span>
      </div>
    </>
  );
}
