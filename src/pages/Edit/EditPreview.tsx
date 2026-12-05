import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import type { Segment } from '@/types/segment';
import type { Subtitle } from '@/types/subtitle';
import { SUBTITLE_FONTS, TEMPLATE_OPTIONS, toRenderOptions, type EditOptions } from './editOptions';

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
  const [time, setTime] = useState(segment.start);
  const [draft, setDraft] = useState<{ id: string; text: string }>();
  const subtitle = draft
    ? subtitles.find(({ id }) => id === draft.id)
    : subtitles.find(({ start, end }) => start <= time && time < end);
  const template = TEMPLATE_OPTIONS.find(({ value }) => value === options.template);
  const vertical = options.template !== 'none';
  const { titleLines } = toRenderOptions(options);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const url = URL.createObjectURL(file);
    video.src = `${url}#t=${segment.start},${segment.end}`;
    return () => URL.revokeObjectURL(url);
  }, [file, segment.start, segment.end]);

  const subtitleStyle = {
    fontFamily: `"${SUBTITLE_FONTS[options.font].family}", var(--font-sans)`,
    fontSize: vertical ? options.size / 2 : options.size,
    fontWeight: options.bold ? 700 : 400,
  };

  return (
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
            {draft ? '자막 수정 중' : '자막을 눌러 수정'}
          </p>
        )}
      </div>
      <div
        className={clsx(
          'flex h-full min-w-0 flex-col justify-center overflow-hidden',
          vertical ? 'aspect-[9/16] max-w-full border border-divider shadow-xl' : 'w-full',
        )}
        style={vertical ? { backgroundColor: template?.color } : undefined}
      >
        {vertical && (
          <div
            className={clsx(
              'flex h-[21.875%] flex-col items-center justify-center px-3 text-center text-sm font-bold break-words',
              options.template === 'white' ? 'text-ink' : 'text-fg',
            )}
          >
            {titleLines.map((line, index) => (
              <span key={index} className='w-full'>
                {line}
              </span>
            ))}
          </div>
        )}
        <div className={clsx('relative min-h-0', vertical ? 'aspect-square' : 'h-full')}>
          <video
            ref={videoRef}
            controls
            playsInline
            preload='metadata'
            aria-label='선택 구간 영상 미리보기'
            className={clsx('h-full w-full bg-black', vertical ? 'object-cover' : 'object-contain')}
            onTimeUpdate={(event) => {
              const video = event.currentTarget;
              if (video.currentTime > segment.end) {
                video.pause();
                video.currentTime = segment.end;
              }
              setTime(video.currentTime);
            }}
            onSeeked={(event) => {
              const video = event.currentTarget;
              if (video.currentTime < segment.start) video.currentTime = segment.start;
            }}
          />
          {subtitle && (
            <div className='absolute inset-x-2 bottom-12 text-center' style={subtitleStyle}>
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
                    'max-w-full cursor-pointer rounded-md border border-accent/60 px-2 py-1 wrap-break-word text-white text-shadow-[0_1px_3px_#000] hover:border-accent focus-visible:border-accent',
                    options.box && 'bg-bg/85',
                  )}
                  onClick={() => {
                    videoRef.current?.pause();
                    setDraft({ id: subtitle.id, text: subtitle.text });
                  }}
                >
                  {subtitle.text}{' '}
                  <span aria-hidden='true' className='text-accent'>
                    ✎
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
        {vertical && <div className='h-[21.875%]' />}
      </div>
    </section>
  );
}
