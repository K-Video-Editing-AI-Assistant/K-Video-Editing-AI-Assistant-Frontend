import { useRef, useState } from 'react';
import OptionButton from '@/components/ui/OptionButton';
import { SUBTITLE_BOLD_FONTS, SUBTITLE_FONTS, TEMPLATE_OPTIONS, type EditOptions, type TitleColor } from './editOptions';

const fieldClass =
  'mt-2 w-full rounded-[10px] border border-divider bg-bg px-3 text-sm text-fg focus:border-accent/70 focus:outline-none';

const TITLE_COLORS = [
  { label: '흰색', color: '#ffffff' },
  { label: '노란색', color: '#ffe500' },
  { label: '검정', color: '#000000' },
] as const;

const swatchClass =
  'size-8 shrink-0 cursor-pointer rounded-md border border-line hover:border-accent aria-pressed:border-accent aria-pressed:ring-1 aria-pressed:ring-accent';

const COLOR_LIMIT = 10;
const TEMPLATE_CUSTOM_COLOR_LIMIT = COLOR_LIMIT - TEMPLATE_OPTIONS.length;
const TITLE_CUSTOM_COLOR_LIMIT = COLOR_LIMIT - TITLE_COLORS.length;

const TEMPLATE_COLOR_KEY = 'edit.custom-template-color';
const TITLE_COLOR_KEY = 'edit.custom-title-color';

function readCustomColors(key: string, limit: number): TitleColor[] {
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return [];
    const colors: unknown = stored.startsWith('#') ? [stored] : JSON.parse(stored);
    if (Array.isArray(colors)) {
      return colors
        .filter(
          (color): color is TitleColor =>
            typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color),
        )
        .slice(0, limit);
    }
  } catch {
    // The color picker can still work when browser storage is unavailable.
  }
  return [];
}

function saveCustomColor(
  key: string,
  colors: TitleColor[],
  color: TitleColor,
  limit: number,
  originalColor?: TitleColor,
) {
  if (colors.includes(color)) return colors;
  if (!originalColor && colors.length >= limit) return colors;
  const nextColors = originalColor
    ? colors.map((saved) => (saved === originalColor ? color : saved))
    : [...colors, color];
  try {
    window.localStorage.setItem(key, JSON.stringify(nextColors));
  } catch {
    // State keeps the colors available for the current edit.
  }
  return nextColors;
}

function bindColorPicker(picker: HTMLInputElement, onPick: (color: TitleColor) => void) {
  const commitColor = () => onPick(picker.value as TitleColor);
  picker.addEventListener('change', commitColor);
  return () => picker.removeEventListener('change', commitColor);
}

function showColorPicker(picker: HTMLInputElement | null, color: TitleColor) {
  if (!picker) return;
  picker.value = color;
  if (picker.showPicker) picker.showPicker();
  else picker.click();
}

type ColorPickerTarget = 'add' | `preset:${string}` | TitleColor;
type ColorDraft = { target: ColorPickerTarget; color: TitleColor };

type EditSettingsProps = {
  options: EditOptions;
  titleColor: TitleColor;
  onPickTitleColor: () => boolean;
  onTitleColorChange: (color: TitleColor) => void;
  onChange: (options: EditOptions) => void;
};

export default function EditSettings({
  options,
  titleColor,
  onPickTitleColor,
  onTitleColorChange,
  onChange,
}: EditSettingsProps) {
  const templatePicker = useRef<HTMLInputElement>(null);
  const titlePicker = useRef<HTMLInputElement>(null);
  const [customTemplateColors, setCustomTemplateColors] = useState(() =>
    readCustomColors(TEMPLATE_COLOR_KEY, TEMPLATE_CUSTOM_COLOR_LIMIT),
  );
  const [customTitleColors, setCustomTitleColors] = useState(() =>
    readCustomColors(TITLE_COLOR_KEY, TITLE_CUSTOM_COLOR_LIMIT),
  );
  const templatePickerTarget = useRef<ColorPickerTarget>('add');
  const titlePickerTarget = useRef<ColorPickerTarget>('add');
  const [templateDraft, setTemplateDraft] = useState<ColorDraft>();
  const [titleDraft, setTitleDraft] = useState<ColorDraft>();
  const customTemplateSelected = options.template !== 'none' && options.templateColor !== undefined;
  const updateTemplateColor = (color: TitleColor) => {
    onChange({ ...options, template: 'black', templateColor: color });
  };
  const pickTemplateColor = (color: TitleColor) => {
    setTemplateDraft(undefined);
    const target = templatePickerTarget.current;
    setCustomTemplateColors(
      saveCustomColor(
        TEMPLATE_COLOR_KEY,
        customTemplateColors,
        color,
        TEMPLATE_CUSTOM_COLOR_LIMIT,
        (target.startsWith('#') ? target : undefined) as TitleColor | undefined,
      ),
    );
    updateTemplateColor(color);
  };
  const pickTitleColor = (color: TitleColor) => {
    setTitleDraft(undefined);
    const target = titlePickerTarget.current;
    setCustomTitleColors(
      saveCustomColor(
        TITLE_COLOR_KEY,
        customTitleColors,
        color,
        TITLE_CUSTOM_COLOR_LIMIT,
        (target.startsWith('#') ? target : undefined) as TitleColor | undefined,
      ),
    );
    onTitleColorChange(color);
  };

  return (
    <section
      aria-labelledby='edit-settings-title'
      className='flex min-w-0 flex-col gap-4 rounded-[20px] border border-divider bg-surface p-5'
    >
      <h2 id='edit-settings-title' className='text-base font-bold'>
        편집 설정
      </h2>
      <div className='grid grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-3'>
        <label className='text-xs text-muted'>
          자막 글꼴
          <select
            className={`${fieldClass} h-10`}
            value={options.font}
            onChange={(event) =>
              onChange({ ...options, font: event.target.value as EditOptions['font'] })
            }
          >
            {Object.entries(SUBTITLE_FONTS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className='text-xs text-muted'>
          자막 크기
          <select
            className={`${fieldClass} h-10`}
            value={options.size}
            onChange={(event) => onChange({ ...options, size: Number(event.target.value) })}
          >
            {[16, 20, 24, 28, 32].map((size) => (
              <option key={size} value={size}>
                {size} px
              </option>
            ))}
          </select>
        </label>
      </div>
      {(['bold', 'box'] as const)
        .filter((field) => field !== 'bold' || SUBTITLE_BOLD_FONTS.has(options.font))
        .map((field) => (
          <fieldset key={field}>
            <legend className='mb-2 text-xs text-muted'>
              {field === 'bold' ? '자막 굵기' : '배경 박스'}
            </legend>
            <div className='grid grid-cols-2 gap-1 rounded-xl border border-divider bg-bg p-1'>
              {(field === 'bold' ? ['보통', '굵게'] : ['있음', '없음']).map((label, index) => {
                const value = field === 'bold' ? index === 1 : index === 0;
                return (
                  <OptionButton
                    key={label}
                    size='compact'
                    selected={options[field] === value}
                    className={
                      options[field] === value
                        ? 'h-8.5!'
                        : 'h-8.5! border-transparent! bg-transparent! font-medium!'
                    }
                    onClick={() => onChange({ ...options, [field]: value })}
                  >
                    {label}
                  </OptionButton>
                );
              })}
            </div>
          </fieldset>
        ))}
      <fieldset>
        <legend className='mb-2 text-xs text-muted'>템플릿 색상</legend>
        <div className='flex flex-wrap items-center gap-2'>
          <button
            type='button'
            title='투명 · 템플릿 없음'
            aria-label='투명 · 템플릿 없음'
            aria-pressed={options.template === 'none'}
            className={`${swatchClass} bg-[conic-gradient(#606060_25%,#292929_0_50%,#606060_0_75%,#292929_0)] bg-size-[10px_10px]`}
            onClick={() => onChange({ ...options, template: 'none' })}
          />
          {TEMPLATE_OPTIONS.filter(({ value }) => value !== 'none').map(
            ({ value, label, color }) => (
              <button
                key={value}
                type='button'
                title={label}
                aria-label={`템플릿 ${label}`}
                aria-pressed={options.template === value && !customTemplateSelected}
                className={swatchClass}
                style={{
                  backgroundColor:
                    templateDraft?.target === `preset:${color}` ? templateDraft.color : color,
                }}
                onClick={() => {
                  templatePickerTarget.current = `preset:${color}`;
                  setTemplateDraft(undefined);
                  showColorPicker(templatePicker.current, color as TitleColor);
                  onChange({ ...options, template: value, templateColor: undefined });
                }}
              />
            ),
          )}
          {customTemplateColors.map((color) => (
            <button
              key={color}
              type='button'
              title={`저장한 템플릿 색상 ${color}`}
              aria-label={`저장한 템플릿 색상 ${color}`}
              aria-pressed={customTemplateSelected && options.templateColor === color}
              className={swatchClass}
              style={{
                backgroundColor: templateDraft?.target === color ? templateDraft.color : color,
              }}
              onClick={() => {
                templatePickerTarget.current = color;
                setTemplateDraft(undefined);
                showColorPicker(templatePicker.current, color);
                updateTemplateColor(color);
              }}
            />
          ))}
          <div className='relative'>
            {customTemplateColors.length < TEMPLATE_CUSTOM_COLOR_LIMIT && (
              <button
                type='button'
                title='템플릿 사용자 지정 색상'
                aria-label='템플릿 사용자 지정 색상'
                style={{
                  backgroundColor:
                    templateDraft?.target === 'add' ? templateDraft.color : undefined,
                }}
                className={`${swatchClass} grid place-items-center border-dashed text-lg leading-none text-fg`}

                onClick={() => {
                  templatePickerTarget.current = 'add';
                  setTemplateDraft(undefined);
                  showColorPicker(
                    templatePicker.current,
                    options.templateColor ?? customTemplateColors.at(-1) ?? '#000000',
                  );
                }}
              >
                <span aria-hidden='true'>+</span>
              </button>
            )}
            <input
              ref={(picker) => {
                templatePicker.current = picker;
                if (picker) return bindColorPicker(picker, pickTemplateColor);
              }}
              type='color'
              aria-label='템플릿 RGB 색상'
              tabIndex={-1}
              className='pointer-events-none absolute inset-0 size-full opacity-0'
              defaultValue={customTemplateColors.at(-1) ?? '#000000'}
              onInput={(event) =>
                setTemplateDraft({
                  target: templatePickerTarget.current,
                  color: event.currentTarget.value as TitleColor,
                })
              }
            />
          </div>
        </div>
        <p className='mt-2 text-xs text-muted'>
          템플릿 색상과 제목 글자색은 기본 색상을 포함해 각각 최대 {COLOR_LIMIT}개까지 저장할 수
          있어요.
        </p>
      </fieldset>
      {options.template !== 'none' && (
        <fieldset>
          <legend className='mb-2 text-xs text-muted'>제목 글자색</legend>
          <div className='flex flex-wrap items-center gap-2'>
            {TITLE_COLORS.map(({ label, color }) => (
              <button
                key={color}
                type='button'
                title={label}
                aria-label={`제목 ${label}`}
                aria-pressed={titleColor === color}
                className={swatchClass}
                style={{
                  backgroundColor:
                    titleDraft?.target === `preset:${color}` ? titleDraft.color : color,
                }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (!onPickTitleColor()) return;
                  titlePickerTarget.current = `preset:${color}`;
                  setTitleDraft(undefined);
                  showColorPicker(titlePicker.current, color);
                  onTitleColorChange(color);
                }}
              />
            ))}
            {customTitleColors.map((color) => (
              <button
                key={color}
                type='button'
                title={`저장한 제목 색상 ${color}`}
                aria-label={`저장한 제목 색상 ${color}`}
                aria-pressed={titleColor === color}
                className={swatchClass}
                style={{ backgroundColor: titleDraft?.target === color ? titleDraft.color : color }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (!onPickTitleColor()) return;
                  titlePickerTarget.current = color;
                  setTitleDraft(undefined);
                  showColorPicker(titlePicker.current, color);
                  onTitleColorChange(color);
                }}
              />
            ))}
            <div className='relative'>
              {customTitleColors.length < TITLE_CUSTOM_COLOR_LIMIT && (
                <button
                  type='button'
                  title='제목 사용자 지정 색상'
                  aria-label='제목 사용자 지정 색상'
                  style={{
                    backgroundColor: titleDraft?.target === 'add' ? titleDraft.color : undefined,
                  }}
                  className={`${swatchClass} grid place-items-center border-dashed text-lg leading-none text-fg`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (!onPickTitleColor()) return;
                    titlePickerTarget.current = 'add';
                    setTitleDraft(undefined);
                    showColorPicker(titlePicker.current, titleColor);
                  }}
                >
                  <span aria-hidden='true'>+</span>
                </button>
              )}
              <input
                ref={(picker) => {
                  titlePicker.current = picker;
                  if (picker) return bindColorPicker(picker, pickTitleColor);
                }}
                type='color'
                aria-label='제목 RGB 색상'
                tabIndex={-1}
                className='pointer-events-none absolute inset-0 size-full opacity-0'
                defaultValue={customTitleColors.at(-1) ?? titleColor}
                onInput={(event) =>
                  setTitleDraft({
                    target: titlePickerTarget.current,
                    color: event.currentTarget.value as TitleColor,
                  })
                }
              />
            </div>
          </div>
        </fieldset>
      )}
    </section>
  );
}
