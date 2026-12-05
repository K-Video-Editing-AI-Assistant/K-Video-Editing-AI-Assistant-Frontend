import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { waitForJob, type JobStatus } from '@/api/jobs';
import { uploadVideo } from '@/api/videos';
import AnalysisFailedModal from '@/components/common/AnalysisFailedModal';
import StepLayout from '@/components/layouts/StepLayout';
import VideoPreview from '@/components/common/VideoPreview';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useVideoDuration } from '@/hooks/useVideoDuration';
import { useUploadStore } from '@/store/useUploadStore';
import { formatDuration } from '@/utils/formatDuration';

function analysisMessage(job: JobStatus | undefined) {
  if (job?.state === 'queued') return '분석을 기다리고 있어요';
  if (job?.state !== 'running') return '분석 상태를 확인하고 있어요';

  const stage = job.stage
    ?.trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  switch (stage) {
    case 'queued':
    case 'pending':
      return '분석을 기다리고 있어요';
    case 'extract_audio':
    case 'audio_extraction':
      return '영상에서 음성을 추출하고 있어요';
    case 'transcribe':
    case 'transcribing':
    case 'transcription':
    case 'speech_recognition':
      return '자막 추출 중';
    case 'preprocessing':
      return '자막 전처리 중';
    case 'analyzing':
      return '영상 분석 중';
    default:
      return '영상을 분석하고 있어요';
  }
}

function Analysis() {
  const navigate = useNavigate();
  const { file, jobId, prepared, setFile, setPrepared, setUploaded } = useUploadStore();
  const duration = useVideoDuration(file);
  const [job, setJob] = useState<JobStatus>();
  const [uploadProgress, setUploadProgress] = useState<number>();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file || jobId || uploadError !== null) return;
    const controller = new AbortController();
    const { signal } = controller;
    // Let Strict Mode clean up its initial effect before sending the upload.
    queueMicrotask(() => {
      if (signal.aborted) return;
      void uploadVideo(file, signal, (percent) => {
        if (!signal.aborted) setUploadProgress(percent);
      })
        .then((result) => {
          if (!signal.aborted) setUploaded(result);
        })
        .catch((cause: unknown) => {
          if (!signal.aborted) setUploadError(errorMessage(cause));
        });
    });
    return () => controller.abort();
  }, [file, jobId, setUploaded, uploadError]);

  useEffect(() => {
    if (!file || !jobId || prepared) return;
    const controller = new AbortController();
    void waitForJob(jobId, controller.signal, setJob)
      .then(() => {
        if (controller.signal.aborted) return;
        setPrepared(true);
        navigate('/request', { replace: true });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(cause));
      });
    return () => controller.abort();
  }, [file, jobId, prepared, setPrepared, navigate]);

  if (!file) return <Navigate to='/upload' replace />;
  if (prepared) return <Navigate to='/request' replace />;

  const uploading = !jobId && uploadError === null;
  const analysisFailed = Boolean(error) || job?.state === 'failed';
  const showProgress = uploadError === null && !analysisFailed && job?.state !== 'succeeded';
  const progressLabel = uploading
    ? uploadProgress === undefined
      ? '업로드 중'
      : uploadProgress === 100
        ? '서버 응답을 기다리는 중'
        : `업로드 중 ${uploadProgress}%`
    : analysisMessage(job);
  const title =
    uploadError !== null
      ? '영상을 준비하지 못했어요'
      : uploading
        ? '영상 업로드 중'
        : analysisFailed
          ? '자막을 추출하지 못했어요'
          : analysisMessage(job);

  return (
    <StepLayout
      currentStep={2}
      title={title}
      description={
        uploadError !== null
          ? '선택한 영상으로 다시 시도할 수 있어요.'
          : uploading
            ? '영상을 준비하고 있어요'
            : ''
      }
      leftAction={
        <Button variant='secondary' disabled={uploading} onClick={() => navigate('/upload')}>
          이전 단계
        </Button>
      }
      rightAction={
        uploadError !== null ? (
          <Button
            onClick={() => {
              setUploadProgress(undefined);
              setUploadError(null);
            }}
          >
            다시 시도
          </Button>
        ) : undefined
      }
    >
      <div className='flex flex-col gap-5 pt-6 pb-8'>
        <div className='relative isolate overflow-hidden rounded-[20px] border border-divider'>
          <VideoPreview
            file={file}
            className='block aspect-video max-h-120 w-full bg-black object-contain'
          />
          {showProgress && (
            <div
              role='status'
              className='absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/65 px-4 text-center text-white'
            >
              <LoadingSpinner />
              <p className='text-lg font-bold tabular-nums sm:text-xl'>{progressLabel}</p>
            </div>
          )}
          {duration !== null && (
            <span className='absolute right-4 bottom-4 rounded-md bg-black/75 px-2 py-1 text-xs font-bold text-white tabular-nums'>
              {formatDuration(duration)}
            </span>
          )}
        </div>
        {uploadError !== null && (
          <p
            role='alert'
            className='rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error'
          >
            {uploadError}
          </p>
        )}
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
