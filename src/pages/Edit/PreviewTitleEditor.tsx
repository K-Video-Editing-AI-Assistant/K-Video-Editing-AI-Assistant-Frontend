import { useRef, type RefObject } from 'react';
import { previewTitleLines, titleFontSize, TITLE_LINE_LIMIT, updateTitle, type EditOptions } from './editOptions';

type PreviewTitleEditorProps = {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  options: EditOptions;
  titleValid: boolean;
  defaultColors?: readonly string[];
  onChange: (options: EditOptions) => void;
  onClose: () => void;
};

export default function PreviewTitleEditor({
  inputRef,
  options,
  titleValid,
  defaultColors,
  onChange,
  onClose,
}: PreviewTitleEditorProps) {
  const colorLayer = useRef<HTMLSpanElement>(null);
  const lines = previewTitleLines(options, true);
  const firstVisibleLine = options.title.split('\n').findIndex((line) => line.trim());

  return (
    <div className='absolute inset-x-0 top-[19.140625%] z-20 font-[Black_Han_Sans] leading-[11.8056cqw]' style={{ fontSize: `${titleFontSize(options.title) / 7.2}cqw` }}>
      <label className='block'>
        <span className='sr-only'>영상 제목</span>
        <span className='relative block'>
          <span
            ref={colorLayer}
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 overflow-hidden text-center whitespace-pre forced-colors:hidden'
          >
            {lines.map((line, index) => (
              <span
                key={index}
                className='block h-[11.8056cqw] min-w-max'
                style={{ color: defaultColors?.[index > firstVisibleLine ? 1 : 0] }}
              >
                {line.map(({ text, color }, runIndex) => (
                  <span key={runIndex} style={{ color }}>
                    {text}
                  </span>
                ))}
              </span>
            ))}
          </span>
          <textarea
            ref={inputRef}
            rows={2}
            wrap='off'
            autoFocus
            className='relative block w-full resize-none [scrollbar-width:none] bg-transparent p-0 text-center text-transparent caret-accent selection:bg-accent/30 placeholder:text-muted focus:outline-none forced-colors:text-[CanvasText]'
            placeholder='제목 입력 · Enter로 줄바꿈'
            aria-describedby='video-title-limit'
            aria-invalid={!titleValid}
            value={options.title}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onClose();
            }}
            onScroll={(event) => {
              const layer = colorLayer.current;
              if (!layer) return;
              layer.scrollTop = event.currentTarget.scrollTop;
              layer.scrollLeft = event.currentTarget.scrollLeft;
            }}
            onChange={(event) => onChange(updateTitle(options, event.currentTarget.value))}
          />
        </span>
        <span
          id='video-title-limit'
          className={titleValid ? 'sr-only' : 'block bg-bg/80 text-center text-xs text-error'}
        >
          {titleValid
            ? `한 줄당 최대 ${TITLE_LINE_LIMIT}자 · 최대 2줄`
            : `한 줄당 ${TITLE_LINE_LIMIT}자, 전체 2줄 이내로 입력해 주세요.`}
        </span>
      </label>
    </div>
  );
}
