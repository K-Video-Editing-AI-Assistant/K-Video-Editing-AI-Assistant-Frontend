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

const waitingStatus = {
  title: '분석을 기다리고 있어요',
  label: '분석 대기 중',
  description: '차례가 되면 자동으로 시작해요.',
};

function analysisStatus(job: JobStatus | undefined) {
  if (job?.state === 'queued') return waitingStatus;
  if (job?.state !== 'running') {
    return {
      title: '분석 상태를 확인하고 있어요',
      label: '상태 확인 중',
      description: '분석이 끝나면 자동으로 다음 단계로 넘어가요.',
    };
  }

  const stage = job.stage
    ?.trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  switch (stage) {
    case 'queued':
    case 'pending':
      return waitingStatus;
    case 'extract_audio':
    case 'audio_extraction':
      return {
        title: '영상에서 음성을 추출하고 있어요',
        label: '음성 추출 중',
        description: '영상의 소리를 분리해 자막을 만들 준비를 해요.',
      };
    case 'transcribe':
    case 'transcribing':
    case 'transcription':
    case 'speech_recognition':
      return {
        title: '자막을 추출하고 있어요',
        label: '자막 추출 중',
        description: '영상 속 음성을 텍스트로 바꾸고 있어요.',
      };
    case 'preprocessing':
      return {
        title: '추출한 자막을 정리하고 있어요',
        label: '자막 전처리 중',
        description: '영상의 내용을 분석할 수 있도록 자막을 다듬고 있어요.',
      };
    default:
      return {
        title: '영상을 분석하고 있어요',
        label: '영상 분석 중',
        description: '영상 내용을 파악해 추천 주제를 준비하고 있어요.',
      };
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
  const status = analysisStatus(job);
  const progressLabel = uploading
    ? uploadProgress === undefined
      ? '업로드 중'
      : uploadProgress === 100
        ? '서버 응답을 기다리는 중'
        : `업로드 중 ${uploadProgress}%`
    : status.label;
  const title =
    uploadError !== null
      ? '영상을 준비하지 못했어요'
      : uploading
        ? '영상을 업로드하고 있어요'
        : analysisFailed
          ? '자막을 추출하지 못했어요'
          : status.title;

  return (
    <StepLayout
      currentStep={2}
      title={title}
      description={
        uploadError !== null
          ? '선택한 영상으로 다시 시도할 수 있어요.'
          : uploading
            ? '업로드가 끝나면 자동으로 자막 추출을 시작해요.'
            : analysisFailed
              ? ''
              : status.description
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
