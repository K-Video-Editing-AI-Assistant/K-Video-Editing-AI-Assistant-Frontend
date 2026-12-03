import OptionButton from '@/components/ui/OptionButton';

import { SUBTITLE_FONTS, TEMPLATE_OPTIONS, type EditOptions } from './editOptions';

const fieldClass = 'mt-2 h-10 w-full rounded-lg border border-line bg-raised px-3 text-sm text-fg';

type EditSettingsProps = {
  options: EditOptions;
  onChange: (options: EditOptions) => void;
};

export default function EditSettings({ options, onChange }: EditSettingsProps) {
  return (
    <section
      aria-labelledby='edit-settings-title'
      className='flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface p-4'
    >
      <h2 id='edit-settings-title' className='text-center text-section font-bold'>
        편집 설정
      </h2>
      <div className='grid grid-cols-2 gap-3'>
        <label className='text-sm'>
          자막 글꼴
          <select
            className={fieldClass}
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
        <label className='text-sm'>
          자막 크기
          <select
            className={fieldClass}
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
      {(['bold', 'box'] as const).map((field) => (
        <fieldset key={field}>
          <legend className='mb-2 text-sm'>{field === 'bold' ? '자막 굵기' : '배경 박스'}</legend>
          <div className='grid grid-cols-2 gap-3'>
            {(field === 'bold' ? ['보통', '굵게'] : ['있음', '없음']).map((label, index) => {
              const value = field === 'bold' ? index === 1 : index === 0;
              return (
                <OptionButton
                  key={label}
                  size='compact'
                  selected={options[field] === value}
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
        <legend className='mb-2 text-sm'>템플릿</legend>
        <div className='grid grid-cols-2 gap-3'>
          {TEMPLATE_OPTIONS.map(({ value, label, color }) => (
            <OptionButton
              key={value}
              selected={options.template === value}
              size='compact'
              className='relative'
              onClick={() => onChange({ ...options, template: value })}
            >
              <span
                aria-hidden='true'
                className='absolute top-1/2 left-3 size-3 -translate-y-1/2 rounded border border-muted'
                style={{ backgroundColor: color }}
              />
              {label}
            </OptionButton>
          ))}
        </div>
      </fieldset>
      {options.template !== 'none' && (
        <fieldset>
          <legend className='text-sm'>영상 제목</legend>
          {[0, 1].map((index) => (
            <input
              key={index}
              aria-label={`영상 제목 ${index + 1}번째 줄`}
              className={fieldClass}
              placeholder={`${index + 1}번째 줄 (최대 20자)`}
              value={options.titleLines[index]}
              onChange={(event) => {
                const titleLines: EditOptions['titleLines'] = [...options.titleLines];
                titleLines[index] = Array.from(event.target.value).slice(0, 20).join('');
                onChange({ ...options, titleLines });
              }}
            />
          ))}
        </fieldset>
      )}
    </section>
  );
}
