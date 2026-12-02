import clsx from 'clsx';
import { useEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { Segment } from '@/types/segment';

type ClipTimelineProps = {
  file: File;
  segments: Segment[];
  activeId?: string;
  onSelect: (id: string) => void;
  onReorder: (id: string, targetId: string) => void;
};

function ClipThumbnail({ file, start }: { file: File; start: number }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const url = URL.createObjectURL(file);
    video.src = `${url}#t=${start}`;
    return () => URL.revokeObjectURL(url);
  }, [file, start]);

  return (
    <video
      ref={ref}
      aria-hidden='true'
      tabIndex={-1}
      muted
      playsInline
      preload='metadata'
      className='pointer-events-none h-12 w-full bg-raised object-cover'
    />
  );
}

export default function ClipTimeline({
  file,
  segments,
  activeId,
  onSelect,
  onReorder,
}: ClipTimelineProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const drag = useRef<{ pointerId: number; startX: number } | null>(null);
  const moved = useRef(false);

  const finishDrag = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const distance = Math.abs(event.clientX - drag.current.startX);
    drag.current = null;
    if (distance < 8) return;

    moved.current = true;
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-clip-id]');
    if (!target || !listRef.current?.contains(target)) return;

    const targetId = target.dataset.clipId;
    if (targetId && targetId !== id) onReorder(id, targetId);
  };

  return (
    <section aria-label='구간 순서' className='mt-3 min-w-0'>
      <p className='mb-2 flex flex-wrap items-center gap-x-3 text-base'>
        <strong>순서</strong>
        <span className='text-sm text-muted'>썸네일을 좌우로 드래그해 순서를 바꾸세요.</span>
      </p>
      <ul ref={listRef} className='flex gap-3 overflow-x-auto pb-1'>
        {segments.map((segment, index) => (
          <li key={segment.id} data-clip-id={segment.id} className='w-40 shrink-0'>
            <button
              type='button'
              aria-pressed={activeId === segment.id}
              aria-keyshortcuts='Alt+ArrowLeft Alt+ArrowRight'
              title='순서 변경: 드래그 또는 Alt + 방향키'
              onClick={(event) => {
                if (event.detail === 0 || !moved.current) onSelect(segment.id);
              }}
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0) return;
                moved.current = false;
                drag.current = { pointerId: event.pointerId, startX: event.clientX };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerUp={(event) => finishDrag(event, segment.id)}
              onLostPointerCapture={(event) => {
                if (drag.current?.pointerId === event.pointerId) drag.current = null;
              }}
              onDragStart={(event) => event.preventDefault()}
              onKeyDown={(event) => {
                if (!event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
                event.preventDefault();
                const target = segments[index + (event.key === 'ArrowLeft' ? -1 : 1)];
                if (target) onReorder(segment.id, target.id);
              }}
              className={clsx(
                'block w-full cursor-grab touch-pan-y overflow-hidden rounded-lg border bg-surface text-left text-xs select-none active:cursor-grabbing',
                activeId === segment.id ? 'border-accent' : 'border-line',
              )}
            >
              <ClipThumbnail file={file} start={segment.start} />
              <span className='flex items-center gap-2 px-2 py-1.5'>
                <span className='min-w-0 flex-1 truncate'>
                  {String(index + 1).padStart(2, '0')} {segment.title}
                </span>
                <span className='shrink-0 text-muted'>
                  {Math.round(segment.end - segment.start)}초
                </span>
                <span aria-hidden='true' className='text-muted'>
                  ⠿
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
