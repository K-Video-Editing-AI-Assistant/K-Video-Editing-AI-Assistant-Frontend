import clsx from 'clsx';
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject } from 'react';
import type { Segment } from '@/types/segment';
import type { Subtitle } from '@/types/subtitle';
import { formatDuration } from '@/utils/formatDuration';
import {
  SUBTITLE_FONTS,
  SUBTITLE_FONT_FIT,
  TEMPLATE_OPTIONS,
  previewTitleLines,
  toRenderOptions,
  titleFontSize,
  type EditOptions,
} from './editOptions';

import { previewCaptions, readPreviewAudio } from './previewCaptions';
import PreviewTitleEditor from './PreviewTitleEditor';

export type EditPreviewControls = {
  seekToSegment: (id: string) => void;
};

type EditPreviewProps = {
  file: File;
  segments: Segment[];
  controlsRef: RefObject<EditPreviewControls | null>;
  onActiveSegmentChange: (id: string) => void;
  options: EditOptions;
  titleInput: RefObject<HTMLTextAreaElement | null>;
  titleValid: boolean;
  onChangeOptions: (options: EditOptions) => void;
  subtitles: Subtitle[];
  highlightWords?: string[];
  onEditSubtitle: (id: string, text: string) => void;
};

export default function EditPreview({
  file,
  segments,
  controlsRef,
  onActiveSegmentChange,
  options,
  titleInput,
  titleValid,
  onChangeOptions,
  subtitles,
  highlightWords,
  onEditSubtitle,
}: EditPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const clips = useMemo(() => {
    let offset = 0;
    return segments.map((segment) => {
      const clip = { segment, offset };
      offset += segment.end - segment.start;
      return clip;
    });
  }, [segments]);
  const clipIndexRef = useRef(0);
  const [position, setPosition] = useState({ index: 0, time: segments[0].start });
  const { segment, offset } = clips[position.index];
  const { time } = position;
  const lastClip = clips[clips.length - 1];
  const duration = lastClip.offset + (lastClip.segment.end - lastClip.segment.start);
  const elapsed = offset + Math.max(0, Math.min(segment.end - segment.start, time - segment.start));
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [editingSubtitleId, setEditingSubtitleId] = useState<string>();
  const [isTitleEditing, setIsTitleEditing] = useState(false);
  const openTitleEditor = () => {
    videoRef.current?.pause();
    setEditingSubtitleId(undefined);
    setIsTitleEditing(true);
  };
  const [audio, setAudio] = useState<Float32Array | null>(null);
  const { subtitleFont, subtitleBold, subtitleBox, subtitleSize, shortsTemplate } =
    toRenderOptions(options);
  const titleLines = useMemo(() => previewTitleLines(options), [options]);
  const vertical = shortsTemplate !== null;
  const template = TEMPLATE_OPTIONS.find(({ value }) => value === options.template);
  const templateColor = options.templateColor ?? template?.color;
  const width = vertical ? 720 : 640;
  const scale = vertical ? 1.65 : 1;
  const captions = useMemo(
    () =>
      previewCaptions(
        subtitles,
        segment,
        Math.max(4, Math.floor(((vertical ? 13 : 16) * 28) / subtitleSize)),
        audio,
        highlightWords,
      ),
    [subtitles, segment, vertical, subtitleSize, audio, highlightWords],
  );
  const cue = captions.find(({ start, end }) => start <= time && time < end);
  const subtitle = editingSubtitleId
    ? subtitles.find(({ id }) => id === editingSubtitleId)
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
    video.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let frame = 0;
    const syncTime = (ended = false) => {
      if (video.seeking || (video.paused && !ended)) return;
      const index = clipIndexRef.current;
      const { segment } = clips[index];
      if (video.currentTime >= segment.end || ended) {
        const next = clips[index + 1]?.segment;
        if (next) {
          clipIndexRef.current = index + 1;
          video.currentTime = next.start;
          setPosition({ index: index + 1, time: next.start });
          onActiveSegmentChange(next.id);
          if (ended) void video.play().catch(() => setIsPlaying(false));
          return;
        }
        video.pause();
        if (video.currentTime > segment.end) video.currentTime = segment.end;
        setPosition({ index, time: segment.end });
        return;
      }
      setPosition({ index, time: Math.max(segment.start, video.currentTime) });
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
    const onTimeUpdate = () => syncTime();
    const onEnded = () => syncTime(true);
    video.addEventListener('play', start);
    video.addEventListener('pause', stop);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('ended', onEnded);
    return () => {
      stop();
      video.removeEventListener('play', start);
      video.removeEventListener('pause', stop);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('ended', onEnded);
    };
  }, [clips, onActiveSegmentChange]);

  const seek = (offset: number) => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    const nextIndex = clips.findIndex((clip) => clip.offset > offset);
    const index = nextIndex === -1 ? clips.length - 1 : nextIndex - 1;
    const clip = clips[index];
    const target = Math.min(clip.segment.end, clip.segment.start + (offset - clip.offset));
    clipIndexRef.current = index;
    video.currentTime = target;
    setEditingSubtitleId(undefined);
    setPosition({ index, time: target });
    onActiveSegmentChange(clip.segment.id);
  };

  useImperativeHandle(controlsRef, () => ({
    seekToSegment(id) {
      const clip = clips.find(({ segment }) => segment.id === id);
      if (clip) seek(clip.offset);
    },
  }));

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    if (position.index === clips.length - 1 && time >= segment.end) seek(0);
    void video.play().catch(() => setIsPlaying(false));
  };

  const units = (px: number) => `${(px / width) * 100}cqw`;
  const outline = ((3 * subtitleSize) / 28) * scale;
  const subtitleStyle = {
    fontFamily: `"${SUBTITLE_FONTS[subtitleFont].family}", var(--font-sans)`,
    fontSize: units(Math.round(subtitleSize * SUBTITLE_FONT_FIT[subtitleFont] * scale)),
    fontWeight: subtitleBold ? 700 : subtitleFont === 'sunflower' ? 500 : 400,
    fontSynthesis: 'none',
    opacity: cue ? Math.max(0, Math.min(1, (time - cue.start) / 0.15, (cue.end - time) / 0.1)) : 1,
  };

  return (
    <>
      <section
        aria-label='미리보기'
        className='relative flex h-110 items-center justify-center overflow-hidden rounded-[20px] border border-divider bg-surface px-5 pt-12 pb-5 xl:pt-5'
      >
        <div className='pointer-events-none absolute top-4 left-5 z-10 text-xs'>
          <p className='font-bold text-muted'>미리보기</p>
          {subtitle && (
            <p className='mt-1 text-subtle'>
              <span aria-hidden='true' className='mr-1 text-accent'>
                ✎
              </span>
              {editingSubtitleId ? '자막 수정 중' : '자막을 눌러 수정'}
            </p>
          )}
        </div>
        <div
          className={clsx(
            '@container relative max-h-full max-w-full overflow-hidden',
            vertical ? 'aspect-[9/16] h-full shadow-xl' : 'aspect-video w-full',
          )}
          style={vertical ? { backgroundColor: templateColor } : undefined}
        >
          {vertical &&
            !isTitleEditing &&
            titleLines.map((line, index) => (
              <button
                key={index}
                type='button'
                aria-label='영상 제목 편집'
                onClick={openTitleEditor}
                className='absolute inset-x-0 z-10 cursor-text text-center leading-none whitespace-nowrap hover:outline hover:outline-accent'
                style={{
                  top: `${([245, 330][index] / 1280) * 100}%`,
                  fontFamily: '"Black Han Sans", var(--font-sans)',
                  fontSize: units(titleFontSize(options.title)),
                  color: template?.title[index],
                  WebkitTextStroke: `${units(2)} ${templateColor}`,
                  paintOrder: 'stroke fill',
                }}
              >
                {line.map(({ text, color }, index) => (
                  <span key={index} style={{ color }}>
                    {text}
                  </span>
                ))}
              </button>
            ))}
          {vertical && !isTitleEditing && titleLines.length === 0 && (
            <button
              type='button'
              onClick={openTitleEditor}
              className='absolute inset-x-0 top-[19%] z-10 mx-auto w-fit rounded bg-bg/80 px-2 py-1 text-xs text-fg hover:text-accent'
            >
              제목 입력
            </button>
          )}
          {vertical && isTitleEditing && (
            <PreviewTitleEditor
              inputRef={titleInput}
              options={options}
              titleValid={titleValid}
              defaultColors={template?.title}
              onChange={onChangeOptions}
              onClose={() => setIsTitleEditing(false)}
            />
          )}
          <video
            ref={videoRef}
            playsInline
            preload='metadata'
            aria-label='선택 구간 영상 미리보기'
            onPointerDown={() => setIsTitleEditing(false)}
            className='absolute inset-0 h-full w-full object-contain'
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              clipIndexRef.current = 0;
              video.currentTime = segments[0].start;
              setPosition({ index: 0, time: segments[0].start });
              onActiveSegmentChange(segments[0].id);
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
              {editingSubtitleId ? (
                <textarea
                  rows={1}
                  maxLength={2000}
                  autoFocus
                  aria-label='자막 문구'
                  className='block [field-sizing:content] w-full resize-none overflow-hidden bg-transparent p-0 text-center leading-tight wrap-break-word text-white caret-accent focus:outline-none'
                  style={{ ...subtitleStyle, opacity: 1, textShadow: '0 1px 2px #151515' }}
                  value={subtitle.text}
                  onChange={(event) => onEditSubtitle(subtitle.id, event.currentTarget.value)}
                  onBlur={() => setEditingSubtitleId(undefined)}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === 'Enter' || event.key === 'Escape') {
                      event.preventDefault();
                      setEditingSubtitleId(undefined);
                    }
                  }}
                />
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
                    setIsTitleEditing(false);
                    setEditingSubtitleId(subtitle.id);
                  }}
                >
                  {cue
                    ? cue.words.map(({ text, opacity, highlightStart, highlightLength }, index) => (
                        <span key={index}>
                          {index > 0 && ' '}
                          <span
                            style={{
                              color: '#fff',
                              opacity,
                            }}
                          >
                            {highlightLength > 0 && highlightStart >= 0 ? (
                              <>
                                {text.slice(0, highlightStart)}
                                <span style={{ color: '#ff4d2e' }}>
                                  {text.slice(highlightStart, highlightStart + highlightLength)}
                                </span>
                                {text.slice(highlightStart + highlightLength)}
                              </>
                            ) : text}
                          </span>
                        </span>
                      ))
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
