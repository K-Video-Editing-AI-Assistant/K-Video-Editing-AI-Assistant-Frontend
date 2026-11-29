import { errorMessage } from '@/api/client';
import { waitForJob } from '@/api/jobs';
import { createRender, toTimeRanges } from '@/api/renders';
import { useRenderStore } from '@/store/useRenderStore';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import GeneratingModal from '@/components/common/GeneratingModal';
import ClipTimeline from './ClipTimeline';
import SegmentPlayer from '@/components/common/SegmentPlayer';
import StepLayout from '@/components/layouts/StepLayout';
import Button from '@/components/ui/Button';
import { useSegmentStore } from '@/store/useSegmentStore';
import { useUploadStore } from '@/store/useUploadStore';

function Edit() {
  const navigate = useNavigate();
  const file = useUploadStore((state) => state.file);
  const segments = useSegmentStore((state) => state.segments);
  const editIds = useSegmentStore((state) => state.editIds);
  const reorderInEdit = useSegmentStore((state) => state.reorderInEdit);
  // The segment the user clicked in the list (null = none clicked yet)
  const [activeId, setActiveId] = useState<string | null>(null);

  const videoId = useUploadStore((state) => state.videoId);
  const recommendation = useSegmentStore((state) => state.recommendation);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const pendingJob = useRef<{ signature: string; jobId: string } | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const handleGenerate = async () => {
    if (!videoId || !recommendation || pending.current || editIds.length === 0) return;
    const ordered = editIds.flatMap((id) => segments.filter((segment) => segment.id === id));
    const input = {
      recommendationId: recommendation.recommendationId,
      clips: toTimeRanges(ordered),
    };
    const signature = JSON.stringify(input);
    pending.current = true;
    setIsGenerating(true);
    setProgress(0);
    setError('');
    controller.current = new AbortController();
    const signal = controller.current.signal;
    try {
      if (pendingJob.current?.signature !== signature) {
        const accepted = await createRender(videoId, input, signal);
        pendingJob.current = { signature, jobId: accepted.jobId };
      }
      const job = await waitForJob(pendingJob.current.jobId, signal, (status) => {
        setProgress(status.progress);
        if (status.state === 'failed') pendingJob.current = null;
      });
      if (!job.resultRef) throw new Error('생성 결과 식별자가 없어요.');
      useRenderStore.getState().setRendered(videoId, job.resultRef, ordered.length);
      pendingJob.current = null;
      navigate('/download');
    } catch (cause) {
      if (!signal.aborted) setError(errorMessage(cause));
    } finally {
      pending.current = false;
      setIsGenerating(false);
    }
  };

  // No video (e.g. the page was refreshed): go back to the upload step
  if (!file) {
    return <Navigate to='/upload' replace />;
  }

  if (!recommendation || recommendation.videoId !== videoId)
    return <Navigate to='/request' replace />;

  // The segments in merge order (editIds holds only the ids)
  const editSegments = editIds.flatMap((id) => segments.filter((segment) => segment.id === id));
  // The segment shown in the player. Falls back to the first one if none is clicked or it was deleted.
  const activeSegment = editSegments.find((segment) => segment.id === activeId) ?? editSegments[0];

  const totalSeconds = editSegments.reduce(
    (sum, segment) => sum + (segment.end - segment.start),
    0,
  );
  const resultName = `${file.name.replace(/\.[^.]+$/, '')}_편집본.mp4`;

  return (
    <StepLayout
      currentStep={5}
      title='합치기 전에 확인하세요'
      leftAction={
        <Button variant='secondary' disabled={isGenerating} onClick={() => navigate('/segments')}>
          구간 다시 선택
        </Button>
      }
      rightAction={
        <Button disabled={editSegments.length === 0 || isGenerating} onClick={handleGenerate}>
          영상 만들기
        </Button>
      }
    >
      {error && (
        <p role='alert' className='mb-4 text-error'>
          {error}
        </p>
      )}
      <fieldset disabled={isGenerating} className='min-w-0 pb-10'>
        <div className='min-w-0'>
          {activeSegment ? (
            <SegmentPlayer file={file} start={activeSegment.start} end={activeSegment.end} />
          ) : (
            <p className='rounded-2xl border border-line bg-surface p-8 text-center text-muted'>
              합칠 구간이 없어요. 구간 다시 선택으로 돌아가 주세요.
            </p>
          )}
          <ClipTimeline
            file={file}
            segments={editSegments}
            activeId={activeSegment?.id}
            onSelect={setActiveId}
            onReorder={reorderInEdit}
          />
        </div>
      </fieldset>
      {isGenerating && (
        <GeneratingModal
          fileName={resultName}
          segmentCount={editSegments.length}
          totalSeconds={totalSeconds}
          progress={progress}
          onClose={() => {
            /* 서버 작업은 취소 API가 없어 완료까지 기다립니다. */
          }}
        />
      )}
    </StepLayout>
  );
}

export default Edit;
