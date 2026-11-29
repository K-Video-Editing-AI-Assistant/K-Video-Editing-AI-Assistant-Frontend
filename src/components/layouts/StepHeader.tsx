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
    <header className='flex h-22 items-center justify-center border-b border-line'>
      <ol className='flex gap-2'>
        {STEPS.map(({ number, label }) => (
          <li key={number}>
            <Step number={number} label={label} status={getStatus(number, currentStep)} />
          </li>
        ))}
      </ol>
    </header>
  );
}

export default StepHeader;
