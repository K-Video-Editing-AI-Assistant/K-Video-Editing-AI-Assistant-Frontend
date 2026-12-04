import { api, unwrap } from './client';
import type { ApiResponse } from './client';

export type VideoUploadAccepted = { videoId: string; jobId: string };
export type AnalysisTopic = { topicId: string; title: string; query: string };

export async function uploadVideo(file: File, signal?: AbortSignal) {
  const form = new FormData();
  form.append('file', file);
  const response = await api.post<ApiResponse<VideoUploadAccepted>>('/api/videos', form, {
    signal,
    timeout: 0,
  });
  return unwrap(response.data);
}

export async function getAnalysisTopics(videoId: string, signal?: AbortSignal) {
  const response = await api.get<ApiResponse<{ videoId: string; topics: AnalysisTopic[] }>>(
    `/api/videos/${encodeURIComponent(videoId)}/analysis`,
    { signal },
  );
  return unwrap(response.data).topics;
}
