import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { waitForJob, type JobStatus } from '@/api/jobs';
import { uploadVideo } from '@/api/videos';
import AnalysisFailedModal from '@/components/common/AnalysisFailedModal';
import StepLayout from '@/components/layouts/StepLayout';
import VideoPreview from '@/components/common/VideoPreview';
import Button from '@/components/ui/Button';
import VideoJobLoading from '@/components/common/VideoJobLoading';
import { useVideoDuration } from '@/hooks/useVideoDuration';
import { useUploadStore } from '@/store/useUploadStore';
import { formatDuration } from '@/utils/formatDuration';

const waitingStatus = {
  title: '분석을 기다리고 있어요',
};

function analysisStatus(job: JobStatus | undefined) {
  if (job?.state === 'queued') return waitingStatus;
  if (job?.state !== 'running') {
    return {
      title: '분석 상태를 확인하고 있어요',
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
      };
    case 'transcribe':
    case 'transcribing':
    case 'transcription':
    case 'speech_recognition':
      return {
        title: '자막을 추출하고 있어요',
      };
    case 'preprocessing':
      return {
        title: '추출한 자막을 정리하고 있어요',
      };
    default:
      return {
        title: '영상을 분석하고 있어요',
      };
  }
}

function Analysis() {
  const navigate = useNavigate();
  const { file, jobId, prepared, setFile, setPrepared, setUploaded } = useUploadStore();
  const duration = useVideoDuration(file);
  const [job, setJob] = useState<JobStatus>();
  const [uploadSent, setUploadSent] = useState(false);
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
        if (!signal.aborted && percent === 100) setUploadSent(true);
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
  const status = analysisStatus(job);
  const title =
    uploadError !== null
      ? '영상을 준비하지 못했어요'
      : uploading
        ? uploadSent
          ? '영상을 저장하고 있어요'
          : '영상을 업로드하고 있어요'
        : analysisFailed
          ? '자막을 추출하지 못했어요'
          : status.title;

  if (uploadError === null && !analysisFailed) {
    return <VideoJobLoading step={2} title={title} />;
  }

  return (
    <StepLayout
      currentStep={2}
      title={title}
      description={uploadError !== null ? '선택한 영상으로 다시 시도할 수 있어요.' : ''}
      rightAction={
        uploadError !== null ? (
          <Button
            onClick={() => {
              setUploadSent(false);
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
