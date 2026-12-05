import { createRecommendation } from '@/api/recommendations';
import { errorMessage } from '@/api/client';
import { getAnalysisTopics } from '@/api/videos';
import { useVideoDuration } from '@/hooks/useVideoDuration';
import { useSegmentStore } from '@/store/useSegmentStore';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import StepLayout from '@/components/layouts/StepLayout';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import VideoPreview from '@/components/common/VideoPreview';
import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';
import { useUploadStore } from '@/store/useUploadStore';

type TargetLength = '30s' | '1m' | 'none';

const LENGTH_OPTIONS: { value: TargetLength; label: string }[] = [
  { value: '30s', label: '30초 이내' },
  { value: '1m', label: '1분 이내' },
  { value: 'none', label: '길이 제한 없음' },
];

function SceneOption({
  selected,
  indicatorSide = 'left',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  selected: boolean;
  indicatorSide?: 'left' | 'right';
}) {
  return (
    <button
      type='button'
      aria-pressed={selected}
      className={clsx(
        'flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-70',
        selected
          ? 'border-accent/70 bg-raised font-bold'
          : 'border-divider bg-[#202020] text-muted',
        indicatorSide === 'right' ? 'min-h-12 justify-between' : 'min-h-13',
      )}
      {...props}
    >
      <span className='min-w-0 wrap-anywhere'>{children}</span>
      <span
        aria-hidden='true'
        className={clsx(
          'grid size-5 shrink-0 place-items-center rounded-full border',
          indicatorSide === 'left' && 'order-first',
          selected ? 'border-accent' : 'border-line',
        )}
      >
        {selected && <span className='size-2.5 rounded-full bg-accent' />}
      </span>
    </button>
  );
}

function Request() {
  const navigate = useNavigate();
  const file = useUploadStore((state) => state.file);
  const videoId = useUploadStore((state) => state.videoId);
  const prepared = useUploadStore((state) => state.prepared);
  const topicsQuery = useQuery({
    queryKey: ['analysis-topics', videoId],
    queryFn: videoId ? ({ signal }) => getAnalysisTopics(videoId, signal) : undefined,
    enabled: Boolean(file && videoId && prepared),
    staleTime: Infinity,
    retry: false,
  });
  const topics = topicsQuery.data ?? [];
  const [selection, setSelection] = useState<{ topicId: string } | 'direct' | null>(null);
  const [directText, setDirectText] = useState('');
  const isDirectInput = selection === 'direct';
  const onlyTopic = topics.length === 1 ? topics[0] : undefined;
  const selectedTopic =
    topics.find(({ topicId }) => selection !== 'direct' && selection?.topicId === topicId) ??
    onlyTopic;
  const requestText = isDirectInput ? directText : (selectedTopic?.query ?? '');
  const requestInput = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (isDirectInput) requestInput.current?.focus();
  }, [isDirectInput]);
  // The chosen target length (1 minute is selected first, like the Figma design)
  const [targetLength, setTargetLength] = useState<TargetLength>('1m');

  const duration = useVideoDuration(file);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const pending = useRef(false);
  useEffect(() => () => controller.current?.abort(), []);
  const handleGenerate = async (text: string) => {
    const query = text.trim();
    if (!videoId || !query || query.length > 2000 || pending.current) return;
    const seconds =
      targetLength === '30s' ? 30 : targetLength === '1m' ? 60 : Math.ceil(duration ?? 0);
    if (seconds <= 0) {
      setError('영상 길이를 확인한 후 다시 시도해 주세요.');
      return;
    }
    pending.current = true;
    setIsGenerating(true);
    setError('');
    controller.current = new AbortController();
    try {
      const result = await createRecommendation(videoId, query, seconds, controller.current.signal);
      if (controller.current.signal.aborted) return;
      if (result.clips.length === 0) {
        setError('요청에 맞는 구간이 없어요. 장면 설명을 바꿔 다시 시도해 주세요.');
        return;
      }
      const segmentStore = useSegmentStore.getState();
      const topic = isDirectInput ? undefined : selectedTopic;
      segmentStore.setRecommendation(result, topic?.title, topic?.topicId);
      segmentStore.selectAll();
      segmentStore.startEdit();
      navigate('/edit');
    } catch (cause) {
      if (!controller.current.signal.aborted) setError(errorMessage(cause));
    } finally {
      pending.current = false;
      setIsGenerating(false);
    }
  };

  // No video (e.g. the page was refreshed): go back to the upload step
  if (!file || !videoId) {
    return <Navigate to='/upload' replace />;
  }

  if (!prepared) return <Navigate to='/analysis' replace />;

  if (isGenerating) {
    return (
      <StepLayout currentStep={3} title='영상에서 어떤 부분을 뽑을까요?' description=''>
        <div className='relative mb-8 overflow-hidden rounded-[20px] border border-divider'>
          <VideoPreview file={file} className='block aspect-video max-h-120 min-h-64 w-full' />
          <div className='absolute inset-0 grid place-items-center bg-black/65 p-4'>
            <div role='status' className='flex flex-col items-center gap-4 text-center'>
              <LoadingSpinner />
              <p className='text-lg font-bold text-white'>추천 구간을 찾고 있어요</p>
            </div>
          </div>
        </div>
      </StepLayout>
    );
  }

  const canGenerate =
    Boolean(requestText.trim()) &&
    requestText.trim().length <= 2000 &&
    (targetLength !== 'none' || Boolean(duration));

  return (
    <StepLayout
      currentStep={3}
      title='영상에서 어떤 부분을 뽑을까요?'
      leftAction={
        <Button variant='secondary' onClick={() => navigate('/analysis')}>
          이전 단계
        </Button>
      }
      rightAction={
        <>
          {!requestText.trim() && (
            <p className='text-xs text-muted'>
              {isDirectInput ? '원하는 장면을 입력해 주세요' : '주제를 하나 골라 주세요'}
            </p>
          )}
          <Button disabled={!canGenerate} onClick={() => void handleGenerate(requestText)}>
            {onlyTopic && !isDirectInput ? '편집으로 건너뛰기' : '추천 구간 생성'}
          </Button>
        </>
      }
    >
      <div className='flex flex-col gap-4 pt-4 pb-12 xl:pt-30'>
        {error && (
          <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/40 bg-error/10 px-4 py-3'>
            <p role='alert' className='text-sm text-error'>
              {error}
            </p>
            <Button
              variant='secondary'
              disabled={!canGenerate}
              onClick={() => void handleGenerate(requestText)}
            >
              다시 시도
            </Button>
          </div>
        )}
        <div className='grid items-start gap-6 md:grid-cols-[minmax(0,600fr)_minmax(0,320fr)]'>
          <section
            aria-labelledby='analysis-topics-heading'
            className='flex min-w-0 flex-col gap-4 rounded-[20px] border border-divider bg-surface p-5 xl:p-6'
          >
            <h2
              id='analysis-topics-heading'
              className='flex items-center gap-2 text-[15px] font-bold'
            >
              <span
                aria-hidden='true'
                className='grid size-5.5 shrink-0 place-items-center rounded-full bg-accent text-xs text-ink'
              >
                1
              </span>
              어떤 장면을 찾을까요?
            </h2>
            <div
              role='group'
              aria-label='장면 요청 방식'
              className='grid grid-cols-2 gap-1 rounded-xl border border-divider bg-bg p-1'
            >
              {[
                { direct: false, label: 'AI 추천' },
                { direct: true, label: '직접 입력' },
              ].map(({ direct, label }) => (
                <button
                  key={label}
                  type='button'
                  aria-pressed={isDirectInput === direct}
                  className={clsx(
                    'min-h-10 cursor-pointer rounded-[9px] border px-2 text-sm disabled:cursor-not-allowed',
                    isDirectInput === direct
                      ? 'border-accent/70 bg-raised font-bold'
                      : 'border-transparent text-muted',
                  )}
                  onClick={() => {
                    if (isDirectInput !== direct) setSelection(direct ? 'direct' : null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {!isDirectInput && (
              <div className='flex flex-col gap-3'>
                <p className='text-[13px] text-muted'>
                  영상 자막을 분석해 찾은 추천 주제예요. 하나만 골라 주세요.
                </p>
                {topicsQuery.isFetching && (
                  <p
                    role='status'
                    className='rounded-lg border border-divider bg-raised px-4 py-3 text-sm text-muted'
                  >
                    추천 주제를 불러오는 중이에요.
                  </p>
                )}
                {topicsQuery.isError && !topicsQuery.isFetching && (
                  <p
                    role='alert'
                    className='rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm text-error'
                  >
                    추천 주제를 불러오지 못했어요.{' '}
                    <button
                      type='button'
                      className='underline'
                      onClick={() => void topicsQuery.refetch()}
                    >
                      다시 불러오기
                    </button>
                  </p>
                )}
                {topicsQuery.isSuccess && topics.length === 0 && (
                  <p className='rounded-lg border border-divider bg-raised px-4 py-3 text-sm text-muted'>
                    추천 주제가 없어요.
                  </p>
                )}
                <div className='grid gap-2'>
                  {topics.map(({ topicId, title }) => (
                    <SceneOption
                      key={topicId}
                      selected={!isDirectInput && selectedTopic?.topicId === topicId}
                      onClick={() => setSelection({ topicId })}
                    >
                      {title}
                    </SceneOption>
                  ))}
                </div>
              </div>
            )}
            {isDirectInput && (
              <div className='flex flex-col gap-3'>
                <label htmlFor='scene-request' className='text-[13px] text-muted'>
                  찾고 싶은 장면을 문장으로 자세히 적어 주세요.
                </label>
                <textarea
                  id='scene-request'
                  ref={requestInput}
                  maxLength={2000}
                  value={directText}
                  onChange={(event) => setDirectText(event.target.value)}
                  placeholder='예: 탄소를 흡수하는 원리를 설명하는 부분'
                  className='min-h-32 w-full resize-y rounded-xl border border-divider bg-bg p-4 text-sm outline-none placeholder:text-muted focus:border-accent/70 disabled:opacity-70'
                />
              </div>
            )}
          </section>

          <section
            aria-labelledby='target-length-heading'
            className='flex min-w-0 flex-col gap-3 rounded-[20px] border border-divider bg-surface p-5 xl:p-6'
          >
            <h2
              id='target-length-heading'
              className='mb-2 flex items-center gap-2 text-[15px] font-bold'
            >
              <span
                aria-hidden='true'
                className='grid size-5.5 shrink-0 place-items-center rounded-full bg-accent text-xs text-ink'
              >
                2
              </span>
              직접 선택할 목표 길이
            </h2>
            {LENGTH_OPTIONS.map((option) => (
              <SceneOption
                key={option.value}
                indicatorSide='right'
                selected={targetLength === option.value}
                onClick={() => setTargetLength(option.value)}
              >
                {option.label}
              </SceneOption>
            ))}
          </section>
        </div>
      </div>
    </StepLayout>
  );
}

export default Request;
