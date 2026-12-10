import StepLayout from '@/components/layouts/StepLayout';
import './VideoJobLoading.css';

export default function VideoJobLoading({ step, title }: { step: 2 | 3 | 4; title: string }) {
  return (
    <StepLayout currentStep={step} title={title} description=''>
      <div
        role='status'
        className='mb-8 grid aspect-video max-h-120 min-h-64 place-items-center rounded-[20px] border border-divider bg-black'
      >
        <span className='sr-only'>{title}</span>
        <div className='loading-cat' aria-hidden='true'>
          <div className='loading-cat-ear loading-cat-ear-left' />
          <div className='loading-cat-ear loading-cat-ear-right' />
          <div className='loading-cat-hood'>
            <div className='loading-cat-play' />
            <div className='loading-cat-face'>• ᴗ •</div>
          </div>
          <div className='loading-cat-foot loading-cat-foot-left' />
          <div className='loading-cat-foot loading-cat-foot-right' />
        </div>
      </div>
    </StepLayout>
  );
}
