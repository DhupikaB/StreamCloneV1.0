export interface Video {
  id: number;
  title: string;
  type: "movie" | "tv";
  year?: number;
  duration?: number;
  overview?: string;
  categories: string[];
  poster_url?: string;
  backdrop_url?: string;
  trailer_youtube_id?: string;
  hover_preview_url?: string;
  video_available: boolean;
}

export interface Comment {
  id: number;
  user_email: string;
  body: string;
  created_at: string;
}

export interface User {
  id: number;
  email: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface SubtitleTrack {
  lang: string;
  label: string;
  url: string;
}

export interface SubtitlesResponse {
  tracks: SubtitleTrack[];
}

export interface VideoProgress {
  currentTime: number;
  duration: number;
  watchedAt: string;
}

export type SearchFilters = {
  type?: "movie" | "tv";
  category?: string;
};