import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Bookmark, Play, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TitleCard } from '@/components/TitleCard';
import { Carousel } from '@/components/Carousel';
import { useAuthStore } from '@/store/authStore';
import { useWatchLater, useToggleWatchLater } from '@/hooks/useApi';
import { Video, VideoProgress } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { data: watchLaterVideos = [], isLoading } = useWatchLater();
  const toggleWatchLater = useToggleWatchLater();

  // Get continue watching from localStorage
  const getContinueWatching = (): { video: Video; progress: VideoProgress }[] => {
    try {
      const stored = localStorage.getItem('video-progress');
      if (!stored) return [];
      
      const progress = JSON.parse(stored);
      return Object.entries(progress)
        .map(([videoId, prog]: [string, any]) => {
          const video = watchLaterVideos.find(v => v.id.toString() === videoId);
          if (!video || prog.currentTime < 30) return null;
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
    try {
      await toggleWatchLater.mutateAsync({
        id: video.id,
        action: 'remove'
      });
    } catch (error) {
      console.error('Failed to remove from watch later:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen pt-8 pb-16">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Card className="glass-strong p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="w-20 h-20 rounded-full bg-gradient-accent flex items-center justify-center text-white text-2xl font-bold">
                  {user?.email?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">
                    Welcome back!
                  </h1>
                  <p className="text-lg text-muted-foreground mt-1">
                    {user?.email}
                  </p>
                  <div className="flex items-center space-x-4 mt-4 text-sm text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <Bookmark className="w-4 h-4" />
                      <span>{watchLaterVideos.length} in Watch Later</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Play className="w-4 h-4" />
                      <span>{continueWatching.length} in Progress</span>
                    </div>
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="glass border-glass-border hover:glass-strong"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </Card>
        </motion.div>

        {/* Content */}
        <div className="space-y-12">
          {/* Continue Watching */}
          {continueWatching.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Carousel title="Continue Watching">
                <div className="flex space-x-4">
                  {continueWatching.map(({ video, progress }) => (
                    <div key={video.id} className="flex-shrink-0 w-80">
                      <TitleCard
                        video={video}
                        onPlay={handleWatchNow}
                        onDetails={handleDetails}
                        onWatchLater={handleWatchLater}
                        isInWatchLater={true}
                        showProgress={(progress.currentTime / progress.duration) * 100}
                      />
                    </div>
                  ))}
                </div>
              </Carousel>
            </motion.div>
          )}

          {/* Watch Later */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <div className="flex space-x-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-video-card w-80 rounded-lg" />
                  ))}
                </div>
              </div>
            ) : watchLaterVideos.length > 0 ? (
              <Carousel title="Watch Later">
                <div className="flex space-x-4">
                  {watchLaterVideos.map((video) => (
                    <div key={video.id} className="flex-shrink-0 w-80">
                      <TitleCard
                        video={video}
                        onPlay={handleWatchNow}
                        onDetails={handleDetails}
                        onWatchLater={handleWatchLater}
                        isInWatchLater={true}
                      />
                    </div>
                  ))}
                </div>
              </Carousel>
            ) : (
              <Card className="glass-strong p-12 text-center">
                <Bookmark className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  Your Watch Later list is empty
                </h3>
                <p className="text-muted-foreground mb-6">
                  Add movies and TV shows you want to watch later
                </p>
                <Button
                  onClick={() => navigate('/search')}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground btn-glow-primary transition-all duration-300"
                >
                  Browse Content
                </Button>
              </Card>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Profile;