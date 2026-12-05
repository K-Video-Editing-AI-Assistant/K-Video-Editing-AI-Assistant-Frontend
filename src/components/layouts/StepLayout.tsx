import type { ReactNode } from 'react';
import StepHeader from '@/components/layouts/StepHeader';

const STEP_DESCRIPTIONS = [
  '편집할 영상 파일을 올리면 자막을 추출해 원하는 장면을 찾아드려요.',
  '영상의 음성을 분석해 자막을 만들고 있어요. 잠시만 기다려 주세요.',
  '추천 주제를 고르거나 원하는 장면을 직접 설명해 주세요.',
  '자막 스타일과 템플릿을 정하고, 구간 순서를 정리한 뒤 영상을 만드세요.',
  '편집이 끝났어요. 결과를 확인하고 영상을 내려받으세요.',
];

type StepLayoutProps = {
  currentStep: number; // 1 to 5
  title: string; // Page title shown at the top of the content
  description?: string;
  children: ReactNode; // Whatever the page puts inside this layout
  leftAction?: ReactNode; // Footer left side (usually the "previous" button)
  rightAction?: ReactNode; // Footer right side (usually the main action button)
};

function StepLayout({
  currentStep,
  title,
  description,
  children,
  leftAction,
  rightAction,
}: StepLayoutProps) {
  return (
    <div className='flex min-h-dvh flex-col lg:flex-row'>
      <StepHeader currentStep={currentStep} />

      <div className='flex min-w-0 flex-1 flex-col'>
        <main className='flex-1 px-5 pt-8 lg:pt-14 xl:px-12 [@media(max-height:800px)]:pt-5'>
          <div className='mb-8 [@media(max-height:800px)]:mb-4'>
            <p className='mb-2 text-xs font-bold tracking-[0.1em] text-accent'>
              STEP {String(currentStep).padStart(2, '0')}
            </p>
            <h1 className='text-[28px] leading-tight font-bold'>{title}</h1>
            <p className='mt-3 text-sm text-muted'>
              {description ?? STEP_DESCRIPTIONS[currentStep - 1]}
            </p>
          </div>
          {children}
        </main>

        <footer className='flex min-h-22 flex-wrap items-center justify-between gap-3 border-t border-divider px-5 py-5 xl:px-12 [@media(max-height:800px)]:min-h-16 [@media(max-height:800px)]:py-3'>
          <div>{leftAction}</div>
          <div className='ml-auto flex flex-wrap items-center gap-4'>{rightAction}</div>
        </footer>
      </div>
    </div>
  );
}

export default StepLayout;
