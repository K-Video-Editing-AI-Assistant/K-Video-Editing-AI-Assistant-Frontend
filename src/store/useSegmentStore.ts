import { useRenderStore } from './useRenderStore';
import { create } from 'zustand';
import type { Recommendation } from '@/api/recommendations';
import type { Segment } from '@/types/segment';

type SegmentState = {
  recommendation: Recommendation | null;
  recommendedTitle: string;
  selectedTopicId: string | undefined;
  setRecommendation: (result: Recommendation, recommendedTitle?: string, selectedTopicId?: string) => void;
  reset: () => void;
  segments: Segment[]; // All recommended segments
  selectedIds: string[]; // Ids of the segments ticked on the selection page
  toggleSelected: (id: string) => void; // Tick or untick one segment
  selectAll: () => void; // Tick every segment
  clearSelection: () => void; // Untick every segment

  editIds: string[]; // Ids in the order they will be merged (edit page)
  startEdit: () => void; // Copy the ticked segments into the edit list
  reorderInEdit: (id: string, targetId: string) => void;
};

export const useSegmentStore = create<SegmentState>((set) => ({
  recommendation: null,
  segments: [],
  recommendedTitle: '',
  selectedTopicId: undefined,
  setRecommendation: (recommendation, recommendedTitle = '', selectedTopicId) => {
    useRenderStore.getState().reset();
    set({
      recommendation,
      recommendedTitle,
      selectedTopicId,
      segments: recommendation.clips.map((clip) => ({
        id: clip.clipId,
        title: clip.reason,
        start: clip.startSeconds,
        end: clip.endSeconds,
      })),
      selectedIds: [],
      editIds: [],
    });
  },
  reset: () =>
    set({
      recommendation: null,
      recommendedTitle: '',
      selectedTopicId: undefined,
      segments: [],
      selectedIds: [],
      editIds: [],
    }),
  selectedIds: [],
  toggleSelected: (id) =>
    set((state) => ({
      selectedIds: state.selectedIds.includes(id)
        ? state.selectedIds.filter((selectedId) => selectedId !== id)
        : [...state.selectedIds, id],
    })),
  selectAll: () => set((state) => ({ selectedIds: state.segments.map((segment) => segment.id) })),
  clearSelection: () => set({ selectedIds: [] }),

  editIds: [],
  // Start from the ticked segments, in the order they appear in the video
  startEdit: () =>
    set((state) => ({
      editIds: state.segments
        .filter((segment) => state.selectedIds.includes(segment.id))
        .map((segment) => segment.id),
    })),
  reorderInEdit: (id, targetId) =>
    set((state) => {
      const from = state.editIds.indexOf(id);
      const to = state.editIds.indexOf(targetId);
      if (from === -1 || to === -1 || from === to) return state;

      const editIds = [...state.editIds];
      editIds.splice(from, 1);
      editIds.splice(to, 0, id);
      return { editIds };
    }),
}));
