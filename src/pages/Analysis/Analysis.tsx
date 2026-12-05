import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { waitForJob } from '@/api/jobs';
import AnalysisFailedModal from '@/components/common/AnalysisFailedModal';
import StepLayout from '@/components/layouts/StepLayout';
import VideoPreview from '@/components/common/VideoPreview';
import Button from '@/components/ui/Button';
import ProgressBar from '@/components/ui/ProgressBar';
import { useUploadStore } from '@/store/useUploadStore';

function Analysis() {
  const navigate = useNavigate();
  const { file, jobId, prepared, setFile, setPrepared } = useUploadStore();
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file || !jobId || prepared) return;
    const controller = new AbortController();
    void waitForJob(jobId, controller.signal, (job) => setProgress(job.progress))
      .then(() => {
        setPrepared(true);
        navigate('/request', { replace: true });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(cause));
      });
    return () => controller.abort();
  }, [file, jobId, prepared, setPrepared, navigate]);

  if (!file || !jobId) return <Navigate to='/upload' replace />;
  if (prepared) return <Navigate to='/request' replace />;

  return (
    <StepLayout
      currentStep={2}
      title='자막 추출 중 . .'
      leftAction={
        <Button variant='secondary' onClick={() => navigate('/upload')}>
          이전 단계
        </Button>
      }
      rightAction={
        <>
          <p className='text-xs text-muted'>분석이 끝나면 다음 단계로 넘어갈 수 있어요</p>
          <Button disabled>분석 중…</Button>
        </>
      }
    >
      <div className='flex flex-col gap-5 pt-6 pb-8'>
        <div className='relative overflow-hidden rounded-[20px] border border-divider'>
          <VideoPreview file={file} className='block aspect-video max-h-100 w-full' />
          {!error && (
            <span className='absolute top-5 left-5 rounded-full border border-accent/50 bg-bg/80 px-3.5 py-2 text-xs font-bold'>
              자막 추출 중
            </span>
          )}
        </div>
        <section
          aria-label='자막 추출 진행률'
          className='space-y-4 rounded-2xl border border-divider bg-surface px-6 py-5'
        >
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div>
              <h2 className='font-bold'>
                {error ? '자막을 추출하지 못했어요' : '자막을 추출하고 있어요'}
              </h2>
              <p className='text-xs text-muted'>음성을 인식해 문장 단위 자막을 만듭니다.</p>
            </div>
            <p className='text-2xl font-bold text-accent tabular-nums'>
              {Math.round(Math.min(100, Math.max(0, progress)))}
              <span className='ml-0.5 text-xs'>%</span>
            </p>
          </div>
          <ProgressBar value={progress} />
        </section>
      </div>
      {error && (
        <AnalysisFailedModal
          file={file}
          error={error}
          onChangeFile={() => {
            setFile(null);
            navigate('/upload');
          }}
          onRetry={() => {
            setFile(file);
            navigate('/upload');
          }}
          onClose={() => navigate('/upload')}
        />
      )}
    </StepLayout>
  );
}

export default Analysis;
