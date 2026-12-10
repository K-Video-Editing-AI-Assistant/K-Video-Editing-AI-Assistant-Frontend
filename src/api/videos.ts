import { api, unwrap } from './client';
import type { ApiResponse } from './client';

export type VideoUploadAccepted = { videoId: string; jobId: string };
export type AnalysisTopic = { topicId: string; title: string; query: string };

export async function uploadVideo(
  file: File,
  signal?: AbortSignal,
  onProgress?: (percent: number) => void,
) {
  const form = new FormData();
  form.append('file', file);
  const response = await api.post<ApiResponse<VideoUploadAccepted>>('/api/videos', form, {
    signal,
    timeout: 0,
    onUploadProgress: onProgress
      ? ({ loaded, total }) => {
          if (total && total > 0) {
            onProgress(Math.min(100, Math.floor((loaded / total) * 100)));
          }
        }
      : undefined,
  });
  return unwrap(response.data);
}

export async function getVideoAnalysis(videoId: string, signal?: AbortSignal) {
  const response = await api.get<
    ApiResponse<{
      videoId: string;
      topics: AnalysisTopic[];
      suggestedKeywords?: { keyword: string; topicIds: string[] }[];
    }>
  >(`/api/videos/${encodeURIComponent(videoId)}/analysis`, { signal });
  return unwrap(response.data);
}

export async function getAnalysisTopics(videoId: string, signal?: AbortSignal) {
  return (await getVideoAnalysis(videoId, signal)).topics;
}
