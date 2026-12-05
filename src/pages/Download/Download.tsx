import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { downloadRenderFile, getRender, renderFileUrl } from '@/api/renders';
import type { RenderResult } from '@/api/renders';
import StepLayout from '@/components/layouts/StepLayout';
import Button from '@/components/ui/Button';
import Metric from '@/components/ui/Metric';
import { formatDuration } from '@/utils/formatDuration';
import { useUploadStore } from '@/store/useUploadStore';
import { useRenderStore } from '@/store/useRenderStore';

function Download() {
  const navigate = useNavigate();
  const file = useUploadStore((state) => state.file);
  const outputName = file ? `${file.name.replace(/\.[^.]+$/, '')}_편집본.mp4` : '';
  const videoId = useUploadStore((state) => state.videoId);
  const rendered = useRenderStore();
  const [result, setResult] = useState<RenderResult | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const downloadController = useRef<AbortController | null>(null);
  const downloading = useRef(false);
  useEffect(() => () => downloadController.current?.abort(), []);
  const handleDownload = async () => {
    if (!result || downloading.current || !file) return;
    downloading.current = true;
    setIsDownloading(true);
    setError('');
    downloadController.current = new AbortController();
    try {
      await downloadRenderFile(result.fileUrl, outputName, downloadController.current.signal);
    } catch (cause) {
      if (!downloadController.current.signal.aborted) setError(errorMessage(cause));
    } finally {
      downloading.current = false;
      setIsDownloading(false);
    }
  };
  useEffect(() => {
    if (!videoId || !rendered.renderId || videoId !== rendered.videoId) return;
    const controller = new AbortController();
    void getRender(videoId, rendered.renderId, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) setResult(response);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(cause));
      });
    return () => controller.abort();
  }, [videoId, rendered.videoId, rendered.renderId, attempt]);

  if (!file) return <Navigate to='/upload' replace />;
  if (!rendered.renderId || videoId !== rendered.videoId) return <Navigate to='/edit' replace />;
  return (
    <StepLayout
      currentStep={5}
      title='완성된 영상을 확인하세요'
      leftAction={
        <Button variant='secondary' onClick={() => navigate('/edit')}>
          다시 편집
        </Button>
      }
      rightAction={
        <Button disabled={!result || isDownloading} onClick={handleDownload}>
          {isDownloading ? '다운로드 중…' : '영상 다운로드'}
        </Button>
      }
    >
      <div className='flex w-full flex-col gap-5 pt-6 pb-10'>
        {!result && !error && (
          <div
            role='status'
            className='grid aspect-video max-h-125 place-items-center rounded-[20px] border border-divider bg-surface p-5 text-sm text-muted'
          >
            생성 결과를 불러오는 중…
          </div>
        )}
        {error && (
          <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/40 bg-error/10 p-4'>
            <p role='alert' className='text-sm text-error'>
              {error}
            </p>
            <Button
              variant='secondary'
              onClick={() => {
                setError('');
                setResult(null);
                setAttempt((value) => value + 1);
              }}
            >
              다시 불러오기
            </Button>
          </div>
        )}
        {result && (
          <>
            <div className='relative overflow-hidden rounded-[20px] border border-divider'>
              <video
                controls
                playsInline
                src={renderFileUrl(result.fileUrl)}
                className='block aspect-video max-h-125 w-full bg-black object-contain'
                aria-label='생성된 영상'
              />
              {!result.isStub && (
                <span className='pointer-events-none absolute top-5 left-5 rounded-full border border-emerald-400/40 bg-bg/80 px-3 py-1.5 text-xs font-bold text-emerald-400'>
                  ✓ 편집 완료
                </span>
              )}
            </div>
            <div className='flex flex-wrap gap-2' aria-label='완성 영상 정보'>
              <Metric compact label='파일' value={outputName} />
              <Metric compact label='구간' value={`${rendered.clipCount}개`} />
              <Metric compact label='길이' value={formatDuration(result.durationSeconds)} />
            </div>
            {result.isStub && (
              <p role='status' className='text-muted'>
                실제 편집 영상이 아닌 개발용 결과입니다.
              </p>
            )}
          </>
        )}
      </div>
    </StepLayout>
  );
}
export default Download;
