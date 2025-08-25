import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { Video, Comment, SearchFilters, SubtitlesResponse } from '@/types';

// Content hooks
export const useTrending = () => {
  return useQuery({
    queryKey: ['trending'],
    queryFn: async (): Promise<Video[]> => {
      const response = await api.get('/content/trending');
      return response.data;
    },
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<string[]> => {
      const response = await api.get('/categories');
      return response.data;
    },
  });
};

export const useSearch = (query: string, filters: SearchFilters = {}) => {
  return useQuery({
    queryKey: ['search', query, filters],
    queryFn: async (): Promise<Video[]> => {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      if (filters.type) params.append('type', filters.type);
      if (filters.category) params.append('category', filters.category);

      const response = await api.get(`/content/search?${params}`);
      return response.data;
    },
    enabled: !!query || Object.keys(filters).length > 0,
  });
};

export const useTitle = (id: string) => {
  return useQuery({
    queryKey: ['title', id],
    queryFn: async (): Promise<Video> => {
      const response = await api.get(`/content/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
};

// Comments hooks
export const useComments = (videoId: string) => {
  return useQuery({
    queryKey: ['comments', videoId],
    queryFn: async (): Promise<Comment[]> => {
      const response = await api.get(`/content/${videoId}/comments`);
      return response.data;
    },
    enabled: !!videoId,
  });
};

export const useAddComment = (videoId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: string): Promise<Comment> => {
      const response = await api.post(`/content/${videoId}/comments`, { body });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', videoId] });
    },
  });
};

// Watch later hooks
export const useWatchLater = () => {
  return useQuery({
    queryKey: ['watchlater'],
    queryFn: async (): Promise<Video[]> => {
      const response = await api.get('/me/watchlater');
      return response.data;
    },
  });
};

export const useToggleWatchLater = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'add' | 'remove' }) => {
      if (action === 'add') {
        await api.post(`/me/watchlater/${id}`);
      } else {
        await api.delete(`/me/watchlater/${id}`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlater'] });
    },
  });
};

// Subtitles hooks
export const useSubtitles = (videoId: string) => {
  return useQuery({
    queryKey: ['subtitles', videoId],
    queryFn: async (): Promise<SubtitlesResponse> => {
      const response = await api.get(`/subtitles/${videoId}`);
      return response.data;
    },
    enabled: !!videoId,
  });
};

export const useGenerateSubtitles = (videoId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      lang = "en",
      translate = true,
      language_hint = "ja",  // assume JP source for your files
    }: { lang?: string; translate?: boolean; language_hint?: string }) => {
      const params = new URLSearchParams({
        lang,
        translate: String(translate),
        language_hint,
      });
      const res = await api.post(`/subtitles/${videoId}/generate?${params.toString()}`);
      return res.data;
    },
    onSuccess: () => {
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["subtitles", videoId] });
      }, 4000);
    },
  });
};
