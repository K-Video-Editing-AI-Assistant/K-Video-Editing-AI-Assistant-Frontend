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
import OptionButton from '@/components/ui/OptionButton';
import { useUploadStore } from '@/store/useUploadStore';

type TargetLength = '30s' | '1m' | 'none';

const LENGTH_OPTIONS: { value: TargetLength; label: string }[] = [
  { value: '30s', label: '30초 이내' },
  { value: '1m', label: '1분 이내' },
  { value: 'none', label: '길이 제한 없음' },
];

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
      segmentStore.setRecommendation(result);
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

  return (
    <StepLayout
      currentStep={3}
      title='영상에서 어떤 부분을 뽑을까요?'
      leftAction={
        <Button
          variant='secondary'
          className='sm:w-48 sm:px-0'
          onClick={() => navigate('/analysis')}
        >
          이전 단계
        </Button>
      }
      rightAction={
        <Button
          className='sm:w-48 sm:px-0'
          disabled={
            isGenerating ||
            !requestText.trim() ||
            requestText.trim().length > 2000 ||
            (targetLength === 'none' && !duration)
          }
          onClick={() => void handleGenerate(requestText)}
        >
          {isGenerating
            ? '추천 생성 중…'
            : onlyTopic && !isDirectInput
              ? '편집으로 건너뛰기'
              : '추천 구간 생성'}
        </Button>
      }
    >
      <div className='flex flex-col gap-15 pb-12'>
        {error && (
          <p role='alert' className='text-error'>
            {error}
          </p>
        )}
        <div className='grid items-center gap-6 lg:grid-cols-[minmax(0,776fr)_minmax(0,384fr)]'>
          <div className='flex flex-col gap-4'>
            <section aria-labelledby='analysis-topics-heading' className='mb-5'>
              <h2 id='analysis-topics-heading' className='text-section font-bold'>
                AI 추천 주제
              </h2>
              <p className='mt-2 mb-2 text-base text-muted'>
                추천 주제를 고르거나 원하는 장면을 직접 입력하세요.
              </p>
              {topicsQuery.isFetching && (
                <p role='status' className='mb-2 text-sm text-muted'>
                  추천 주제를 불러오는 중이에요.
                </p>
              )}
              {topicsQuery.isError && !topicsQuery.isFetching && (
                <p role='alert' className='mb-2 text-sm text-error'>
                  추천 주제를 불러오지 못했어요.{' '}
                  <button
                    type='button'
                    className='underline'
                    disabled={isGenerating}
                    onClick={() => void topicsQuery.refetch()}
                  >
                    다시 불러오기
                  </button>
                </p>
              )}
              {topicsQuery.isSuccess && topics.length === 0 && (
                <p className='mb-2 text-sm text-muted'>추천 주제가 없어요.</p>
              )}
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                {topics.map(({ topicId, title }) => (
                  <OptionButton
                    key={topicId}
                    selected={!isDirectInput && selectedTopic?.topicId === topicId}
                    className='text-base!'
                    disabled={isGenerating}
                    onClick={() => setSelection({ topicId })}
                  >
                    {title}
                  </OptionButton>
                ))}
                <OptionButton
                  selected={isDirectInput}
                  className='text-base!'
                  disabled={isGenerating}
                  onClick={() => setSelection('direct')}
                >
                  직접 입력
                </OptionButton>
              </div>
            </section>
            {isDirectInput && (
              <div className='flex flex-col gap-4'>
                <label htmlFor='scene-request' className='text-section font-bold'>
                  원하는 장면 직접 입력
                </label>
                <textarea
                  id='scene-request'
                  ref={requestInput}
                  maxLength={2000}
                  disabled={isGenerating}
                  value={directText}
                  onChange={(event) => setDirectText(event.target.value)}
                  placeholder='예: 탄소를 흡수하는 원리를 설명하는 부분'
                  className='min-h-26 w-full resize-y rounded-xl border border-subtle bg-bg px-6 py-8 text-base font-bold placeholder:text-muted'
                />
              </div>
            )}
          </div>

          <section
            aria-labelledby='target-length-heading'
            className='flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-4'
          >
            <h2 id='target-length-heading' className='text-center text-section font-bold'>
              직접 선택할 목표 길이
            </h2>
            {LENGTH_OPTIONS.map((option) => (
              <OptionButton
                key={option.value}
                className='text-base!'
                disabled={isGenerating}
                selected={targetLength === option.value}
                onClick={() => setTargetLength(option.value)}
              >
                {option.label}
              </OptionButton>
            ))}
          </section>
        </div>
      </div>
    </StepLayout>
  );
}

export default Request;
