import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeroSlideshow } from '@/components/HeroSlideshow';
import { Carousel } from '@/components/Carousel';
import { TitleCard } from '@/components/TitleCard';
import { useTrending, useCategories, useWatchLater, useToggleWatchLater } from '@/hooks/useApi';
import { Video, VideoProgress } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

const Home = () => {
  const navigate = useNavigate();
  const { data: trending = [], isLoading: trendingLoading } = useTrending();
  const { data: categories = [] } = useCategories();
  const { data: watchLaterVideos = [] } = useWatchLater();
  const toggleWatchLater = useToggleWatchLater();

  // Get continue watching from localStorage
  const getContinueWatching = (): { video: Video; progress: VideoProgress }[] => {
    try {
      const stored = localStorage.getItem('video-progress');
      if (!stored) return [];
      
      const progress = JSON.parse(stored);
      return Object.entries(progress)
        .map(([videoId, prog]: [string, any]) => {
          const video = trending.find(v => v.id.toString() === videoId);
          if (!video || prog.currentTime < 30) return null; // Only show if watched > 30s
          return { video, progress: prog };
        })
        .filter(Boolean) as { video: Video; progress: VideoProgress }[];
    } catch {
      return [];
    }
  };

  const continueWatching = getContinueWatching();

  const handleWatchNow = (video: Video) => {
    navigate(`/watch/${video.id}`);
  };

  const handleDetails = (video: Video) => {
    navigate(`/title/${video.id}`);
  };

  const handleWatchLater = async (video: Video) => {
    const isInWatchLater = watchLaterVideos.some(v => v.id === video.id);
    try {
      await toggleWatchLater.mutateAsync({
        id: video.id,
        action: isInWatchLater ? 'remove' : 'add'
      });
    } catch (error) {
      console.error('Failed to toggle watch later:', error);
    }
  };

  const getVideosByCategory = (category: string) => {
    return trending.filter(video => 
      video.categories.some(cat => 
        cat.toLowerCase().includes(category.toLowerCase())
      )
    ).slice(0, 10);
  };

  if (trendingLoading) {
    return (
      <div className="min-h-screen">
        {/* Hero skeleton */}
        <div className="h-screen">
          <Skeleton className="w-full h-full" />
        </div>
        
        {/* Carousels skeleton */}
        <div className="space-y-8 p-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <div className="flex space-x-4">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Skeleton key={j} className="aspect-video-card w-64 rounded-lg" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      {trending.length > 0 && (
        <HeroSlideshow
          videos={trending.slice(0, 5)}
          onWatchNow={handleWatchNow}
          onDetails={handleDetails}
          onWatchLater={handleWatchLater}
        />
      )}

      {/* Content Carousels */}
      <div className="space-y-12 py-12">
        {/* Continue Watching */}
        {continueWatching.length > 0 && (
          <Carousel title="Continue Watching">
            <div className="flex space-x-4">
              {continueWatching.map(({ video, progress }) => (
                <div key={video.id} className="flex-shrink-0 w-80">
                  <TitleCard
                    video={video}
                    onPlay={handleWatchNow}
                    onDetails={handleDetails}
                    onWatchLater={handleWatchLater}
                    isInWatchLater={watchLaterVideos.some(v => v.id === video.id)}
                    showProgress={(progress.currentTime / progress.duration) * 100}
                  />
                </div>
              ))}
            </div>
          </Carousel>
        )}

        {/* Trending */}
        <Carousel title="Trending Now">
          <div className="flex space-x-4">
            {trending.slice(0, 10).map((video) => (
              <div key={video.id} className="flex-shrink-0 w-80">
                <TitleCard
                  video={video}
                  onPlay={handleWatchNow}
                  onDetails={handleDetails}
                  onWatchLater={handleWatchLater}
                  isInWatchLater={watchLaterVideos.some(v => v.id === video.id)}
                />
              </div>
            ))}
          </div>
        </Carousel>

        {/* Movies */}
        <Carousel title="Movies">
          <div className="flex space-x-4">
            {trending.filter(v => v.type === 'movie').slice(0, 10).map((video) => (
              <div key={video.id} className="flex-shrink-0 w-80">
                <TitleCard
                  video={video}
                  onPlay={handleWatchNow}
                  onDetails={handleDetails}
                  onWatchLater={handleWatchLater}
                  isInWatchLater={watchLaterVideos.some(v => v.id === video.id)}
                />
              </div>
            ))}
          </div>
        </Carousel>

        {/* TV Shows */}
        <Carousel title="TV Shows">
          <div className="flex space-x-4">
            {trending.filter(v => v.type === 'tv').slice(0, 10).map((video) => (
              <div key={video.id} className="flex-shrink-0 w-80">
                <TitleCard
                  video={video}
                  onPlay={handleWatchNow}
                  onDetails={handleDetails}
                  onWatchLater={handleWatchLater}
                  isInWatchLater={watchLaterVideos.some(v => v.id === video.id)}
                />
              </div>
            ))}
          </div>
        </Carousel>

        {/* Category-based carousels */}
        {categories.slice(0, 3).map((category) => {
          const categoryVideos = getVideosByCategory(category);
          if (categoryVideos.length === 0) return null;
          
          return (
            <Carousel key={category} title={category}>
              <div className="flex space-x-4">
                {categoryVideos.map((video) => (
                  <div key={video.id} className="flex-shrink-0 w-80">
                    <TitleCard
                      video={video}
                      onPlay={handleWatchNow}
                      onDetails={handleDetails}
                      onWatchLater={handleWatchLater}
                      isInWatchLater={watchLaterVideos.some(v => v.id === video.id)}
                    />
                  </div>
                ))}
              </div>
            </Carousel>
          );
        })}
      </div>
    </div>
  );
};

export default Home;