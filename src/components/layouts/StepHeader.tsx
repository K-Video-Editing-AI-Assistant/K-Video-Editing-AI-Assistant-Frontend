import Step from '@/components/layouts/Step';

const STEPS = [
  { number: 1, label: '업로드' },
  { number: 2, label: '분석' },
  { number: 3, label: '장면 찾기' },
  { number: 4, label: '편집' },
  { number: 5, label: '다운로드' },
];

type StepHeaderProps = {
  currentStep: number; // 1 to 5
};

// Decide how each step should look compared to the current one
function getStatus(number: number, currentStep: number) {
  if (number < currentStep) return 'done';
  if (number === currentStep) return 'current';
  return 'upcoming';
}

function StepHeader({ currentStep }: StepHeaderProps) {
  return (
    <aside
      aria-label='편집 워크플로'
      className='flex shrink-0 flex-col border-divider bg-sidebar max-lg:border-b lg:w-60 lg:border-r'
    >
      <div className='flex items-center gap-3 px-6 pt-7'>
        <span
          aria-hidden='true'
          className='grid size-9 place-items-center rounded-[11px] bg-accent'
        >
          <span className='ml-0.5 border-y-[5px] border-l-8 border-y-transparent border-l-ink' />
        </span>
        <div>
          <p className='text-[15px] font-bold'>자연어 영상편집</p>
          <p className='text-[11px] text-subtle'>AI Video Studio</p>
        </div>
      </div>
      <p className='mt-5 px-6 text-[11px] font-bold tracking-[0.12em] text-subtle lg:mt-11'>
        WORKFLOW
      </p>
      <ol className='mt-2 flex gap-2 overflow-x-auto px-6 pb-4 lg:flex-col lg:overflow-visible'>
        {STEPS.map(({ number, label }) => (
          <li key={number}>
            <Step number={number} label={label} status={getStatus(number, currentStep)} />
          </li>
        ))}
      </ol>
      <div className='mx-4 mt-auto mb-6 rounded-[14px] border border-divider bg-surface p-4'>
        <div className='mb-2.5 flex justify-between text-xs'>
          <span className='text-muted'>진행 상황</span>
          <span className='font-bold'>
            {currentStep} / {STEPS.length}
          </span>
        </div>
        <progress
          aria-label='워크플로 진행 상황'
          className='block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-raised [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent'
          max={STEPS.length}
          value={currentStep}
        />
      </div>
    </aside>
  );
}

export default StepHeader;
