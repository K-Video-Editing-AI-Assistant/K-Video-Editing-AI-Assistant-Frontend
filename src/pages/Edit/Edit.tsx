import { useQuery } from '@tanstack/react-query';
import { getVideoAnalysis } from '@/api/videos';
import { errorMessage } from '@/api/client';
import { getTranscript } from '@/api/transcript';
import { waitForJob } from '@/api/jobs';
import { createRender, toTimeRanges, type RenderInput } from '@/api/renders';
import { useRenderStore } from '@/store/useRenderStore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import VideoJobLoading from '@/components/common/VideoJobLoading';
import ClipTimeline from './ClipTimeline';
import EditPreview, { type EditPreviewControls } from './EditPreview';
import EditSettings from './EditSettings';
import {
  formatRecommendedTitle,
  isTitleValid,
  toRenderOptions,
  type EditOptions,
  type TitleColor,
} from './editOptions';
import { toRenderSubtitles } from './renderSubtitles';
import type { Subtitle } from '@/types/subtitle';
import { useSubtitleStore } from '@/store/useSubtitleStore';
import StepLayout from '@/components/layouts/StepLayout';
import Button from '@/components/ui/Button';
import { useSegmentStore } from '@/store/useSegmentStore';
import { useUploadStore } from '@/store/useUploadStore';

function Edit() {
  const navigate = useNavigate();
  const file = useUploadStore((state) => state.file);
  const segments = useSegmentStore((state) => state.segments);
  const editIds = useSegmentStore((state) => state.editIds);
  const editSegments = useMemo(
    () => editIds.flatMap((id) => segments.filter((segment) => segment.id === id)),
    [editIds, segments],
  );
  const reorderInEdit = useSegmentStore((state) => state.reorderInEdit);
  const previewRef = useRef<EditPreviewControls>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const videoId = useUploadStore((state) => state.videoId);
  const savedSubtitles = useSubtitleStore((state) =>
    state.videoId === videoId ? state.subtitles : undefined,
  );
  const [subtitleEdits, setSubtitleEdits] = useState<Record<string, string>>({});
  const [subtitleError, setSubtitleError] = useState('');
  const [subtitleAttempt, setSubtitleAttempt] = useState(0);
  const recommendedTitle = useSegmentStore((state) => state.recommendedTitle);
  const [options, setOptions] = useState<EditOptions>(() => ({
    font: 'nanum_gothic',
    size: 24,
    bold: false,
    box: false,
    template: 'black',
    title: formatRecommendedTitle(recommendedTitle),
  }));
  const titleInput = useRef<HTMLTextAreaElement>(null);
  const [titleColor, setTitleColor] = useState<TitleColor>('#ffe500');
  const [colorNotice, setColorNotice] = useState('');
  const titleColorSelection = useRef<{
    start: number;
    end: number;
  } | null>(null);

  const openTitleColorPicker = () => {
    setColorNotice('');
    const input = titleInput.current;
    if (!input || !input.value.slice(input.selectionStart, input.selectionEnd).trim()) {
      setColorNotice('미리보기에서 제목을 누르고 색을 바꿀 글자를 선택해 주세요.');
      input?.focus();
      titleColorSelection.current = null;
      return false;
    }
    titleColorSelection.current = { start: input.selectionStart, end: input.selectionEnd };
    return true;
  };

  const applyColor = (color: TitleColor) => {
    if (!titleColorSelection.current) return;
    const { start, end } = titleColorSelection.current;
    setTitleColor(color);
    setOptions((current) => ({
      ...current,
      titleColors: Array.from({ length: current.title.length }, (_, index) =>
        index >= start && index < end ? color : current.titleColors?.[index],
      ),
    }));
  };

  const titleValid = isTitleValid(options);
  useEffect(() => {
    if (!videoId || savedSubtitles) return;
    const controller = new AbortController();
    void getTranscript(videoId, controller.signal)
      .then((segments) => {
        if (controller.signal.aborted) return;
        useSubtitleStore.getState().setSubtitles(
          videoId,
          segments.map((segment, index) => ({
            id: String(index),
            start: segment.startSeconds,
            end: segment.endSeconds,
            text: segment.text,
          })),
        );
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setSubtitleError(errorMessage(cause));
      });
    return () => controller.abort();
  }, [videoId, savedSubtitles, subtitleAttempt]);

  const subtitles = useMemo<Subtitle[]>(
    () =>
      savedSubtitles?.map((subtitle) => ({
        ...subtitle,
        text: subtitleEdits[subtitle.id] ?? subtitle.text,
      })) ?? [],
    [savedSubtitles, subtitleEdits],
  );

  const recommendation = useSegmentStore((state) => state.recommendation);
  const selectedTopicId = useSegmentStore((state) => state.selectedTopicId);
  const { data: highlightWords } = useQuery({
    queryKey: ['edit-keywords', videoId, recommendation?.recommendationId, selectedTopicId],
    queryFn: async ({ signal }) => {
      if (!videoId || !selectedTopicId) return [];
      const { suggestedKeywords = [] } = await getVideoAnalysis(videoId, signal);
      return suggestedKeywords
        .filter(({ topicIds }) => topicIds.includes(selectedTopicId))
        .map(({ keyword }) => keyword);
    },
    enabled: Boolean(videoId && recommendation?.videoId === videoId && selectedTopicId),
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const pendingJob = useRef<{ signature: string; jobId: string } | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const handleGenerate = async () => {
    if (!videoId || !recommendation || pending.current || editIds.length === 0 || !titleValid)
      return;
    const clips = toTimeRanges(editSegments);
    const input: RenderInput = {
      recommendationId: recommendation.recommendationId,
      topicId: selectedTopicId,
      clips,
      ...toRenderOptions(options),
    };
    if (Object.keys(subtitleEdits).length > 0) {
      input.subtitles = toRenderSubtitles(clips, subtitles);
    }
    const signature = JSON.stringify(input);
    pending.current = true;
    setIsGenerating(true);
    setError('');
    controller.current = new AbortController();
    const signal = controller.current.signal;
    try {
      if (pendingJob.current?.signature !== signature) {
        const accepted = await createRender(videoId, input, signal);
        pendingJob.current = { signature, jobId: accepted.jobId };
      }
      const job = await waitForJob(pendingJob.current.jobId, signal, (status) => {
        if (status.state === 'failed') pendingJob.current = null;
      });
      if (!job.resultRef) throw new Error('생성 결과 식별자가 없어요.');
      useRenderStore.getState().setRendered(videoId, job.resultRef, editSegments.length);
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

  const previewOrder = JSON.stringify(editSegments.map(({ id, start, end }) => [id, start, end]));

  return (
    <>
      {isGenerating && <VideoJobLoading step={4} title='편집한 영상을 만들고 있어요' />}
      <div hidden={isGenerating}>
        <StepLayout
          currentStep={4}
          title='합치기 전에 확인하세요'
          leftAction={
            <Button
              variant='secondary'
              disabled={isGenerating}
              onClick={() => navigate('/request')}
            >
              구간 다시 선택
            </Button>
          }
          rightAction={
            <Button
              disabled={editSegments.length === 0 || isGenerating || !titleValid}
              onClick={handleGenerate}
            >
              영상 만들기
            </Button>
          }
        >
          {error && (
            <p
              role='alert'
              className='mb-4 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error'
            >
              {error}
            </p>
          )}
          <fieldset
            disabled={isGenerating}
            className='grid min-w-0 items-start gap-6 pb-10 lg:grid-cols-[minmax(0,560fr)_minmax(0,360fr)]'
          >
            <div className='min-w-0'>
              {editSegments.length > 0 ? (
                <EditPreview
                  key={previewOrder}
                  controlsRef={previewRef}
                  file={file}
                  segments={editSegments}
                  onActiveSegmentChange={setActiveId}
                  options={options}
                  titleInput={titleInput}
                  titleValid={titleValid}
                  onChangeOptions={setOptions}
                  subtitles={subtitles}
                  highlightWords={highlightWords}
                  onEditSubtitle={(id, text) =>
                    setSubtitleEdits((edits) => ({ ...edits, [id]: text }))
                  }
                />
              ) : (
                <p className='rounded-[20px] border border-divider bg-surface p-8 text-center text-muted'>
                  합칠 구간이 없어요. 구간을 다시 선택해 주세요.
                </p>
              )}
              {colorNotice && (
                <p role='status' className='mt-2 text-sm text-muted'>
                  {colorNotice}
                </p>
              )}
              {subtitleError && (
                <p
                  role='alert'
                  className='mt-4 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error'
                >
                  {subtitleError}{' '}
                  <button
                    type='button'
                    className='underline'
                    onClick={() => {
                      setSubtitleError('');
                      setSubtitleAttempt((attempt) => attempt + 1);
                    }}
                  >
                    자막 다시 불러오기
                  </button>
                </p>
              )}
              {editSegments.length > 1 && (
                <ClipTimeline
                  file={file}
                  segments={editSegments}
                  activeId={activeId ?? editSegments[0]?.id}
                  onSelect={(id) => previewRef.current?.seekToSegment(id)}
                  onReorder={(id, targetId) => {
                    setActiveId(null);
                    reorderInEdit(id, targetId);
                  }}
                />
              )}
            </div>
            <EditSettings
              options={options}
              titleColor={titleColor}
              onPickTitleColor={openTitleColorPicker}
              onTitleColorChange={applyColor}
              onChange={setOptions}
            />
          </fieldset>
        </StepLayout>
      </div>
    </>
  );
}

export default Edit;
