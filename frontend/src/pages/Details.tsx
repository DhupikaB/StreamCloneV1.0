import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Plus, Check, Share2, ArrowLeft, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrailerModal } from '@/components/TrailerModal';
import { CommentSection } from '@/components/CommentSection';
import { useTitle, useWatchLater, useToggleWatchLater, useGenerateSubtitles } from '@/hooks/useApi';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

const Details = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [showTrailer, setShowTrailer] = useState(false);
  const [selectedLang, setSelectedLang] = useState('en');
  const [translateSubtitles, setTranslateSubtitles] = useState(false);
  
  const { data: video, isLoading } = useTitle(id!);
  const { data: watchLaterVideos = [] } = useWatchLater();
  const toggleWatchLater = useToggleWatchLater();
  const generateSubtitles = useGenerateSubtitles(id!);

  const isInWatchLater = watchLaterVideos.some(v => v.id === video?.id);

  const handleWatchNow = () => {
    navigate(`/watch/${id}`);
  };

  const handleWatchLater = async () => {
    if (!video) return;
    
    try {
      await toggleWatchLater.mutateAsync({
        id: video.id,
        action: isInWatchLater ? 'remove' : 'add'
      });
      toast({
        title: isInWatchLater ? 'Removed from Watch Later' : 'Added to Watch Later',
        description: isInWatchLater 
          ? `${video.title} has been removed from your list`
          : `${video.title} has been added to your list`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update watch later list',
        variant: 'destructive',
      });
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: video?.title,
        text: `Check out ${video?.title} on CineWave`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: 'Link Copied',
        description: 'Share link has been copied to clipboard',
      });
    }
  };

  const handleGenerateSubtitles = async () => {
    try {
      await generateSubtitles.mutateAsync({
        lang: selectedLang,
        translate: translateSubtitles
      });
      toast({
        title: 'Generating Subtitles',
        description: 'AI subtitles are being generated. You can start watching and they will appear shortly.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to generate subtitles',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <div className="relative h-96">
          <Skeleton className="w-full h-full" />
        </div>
        <div className="container mx-auto px-4 py-8 space-y-6">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Video not found</h1>
          <Button onClick={() => navigate('/')} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative h-96 md:h-[500px] overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${video.backdrop_url || video.poster_url || '/placeholder.svg'})`
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        
        {/* Back Button */}
        <Button
          onClick={() => navigate(-1)}
          variant="ghost"
          size="icon"
          className="absolute top-4 left-4 z-10 glass hover:glass-strong text-foreground"
        >
          <ArrowLeft className="w-6 h-6" />
        </Button>

        {/* Play Trailer Button */}
        {video.trailer_youtube_id && (
          <Button
            onClick={() => setShowTrailer(true)}
            variant="ghost"
            size="lg"
            className="absolute inset-0 m-auto w-24 h-24 rounded-full glass hover:glass-strong text-foreground"
          >
            <Play className="w-8 h-8 ml-1" />
          </Button>
        )}
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Title and Meta */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h1 className="text-3xl md:text-5xl font-bold text-foreground">
                {video.title}
              </h1>
              
              <div className="flex items-center space-x-4 text-muted-foreground">
                {video.year && <span>{video.year}</span>}
                {video.duration && (
                  <>
                    <span>•</span>
                    <span>{Math.floor(video.duration / 60)}h {video.duration % 60}m</span>
                  </>
                )}
                <span>•</span>
                <span className="capitalize">{video.type}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {video.categories.map((category) => (
                  <Badge key={category} variant="secondary">
                    {category}
                  </Badge>
                ))}
              </div>

              {video.overview && (
                <p className="text-lg text-foreground/90 leading-relaxed">
                  {video.overview}
                </p>
              )}
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex flex-wrap items-center gap-4"
            >
              <Button
                size="lg"
                onClick={handleWatchNow}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 btn-glow-primary transition-all duration-300"
              >
                <Play className="w-5 h-5 mr-2" />
                Watch Now
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={handleWatchLater}
                className="glass border-glass-border hover:glass-strong hover:border-accent hover:shadow-glow-crimson transition-all duration-300"
              >
                {isInWatchLater ? (
                  <Check className="w-5 h-5 mr-2" />
                ) : (
                  <Plus className="w-5 h-5 mr-2" />
                )}
                {isInWatchLater ? 'In Watch Later' : 'Watch Later'}
              </Button>

              <Button
                size="lg"
                variant="ghost"
                onClick={handleShare}
                className="glass hover:glass-strong"
              >
                <Share2 className="w-5 h-5 mr-2" />
                Share
              </Button>
            </motion.div>

            {/* Comments Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <CommentSection videoId={id!} />
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Poster */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="aspect-poster rounded-lg overflow-hidden"
            >
              <img
                src={video.poster_url || '/placeholder.svg'}
                alt={video.title}
                className="w-full h-full object-cover"
              />
            </motion.div>

            {/* AI Subtitles */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-strong p-6 space-y-4">
                <div className="flex items-center space-x-2">
                  <Settings className="w-5 h-5 text-accent" />
                  <h3 className="text-lg font-semibold text-foreground">AI Subtitles</h3>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-muted-foreground mb-2 block">
                      Language
                    </label>
                    <Select value={selectedLang} onValueChange={setSelectedLang}>
                      <SelectTrigger className="glass bg-glass/50 border-glass-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                        <SelectItem value="ja">Japanese</SelectItem>
                        <SelectItem value="si">Sinhala</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="translate"
                      checked={translateSubtitles}
                      onChange={(e) => setTranslateSubtitles(e.target.checked)}
                      className="rounded border-glass-border"
                    />
                    <label htmlFor="translate" className="text-sm text-foreground">
                      Translate to selected language
                    </label>
                  </div>

                  <Button
                    onClick={handleGenerateSubtitles}
                    disabled={generateSubtitles.isPending}
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground btn-glow-accent transition-all duration-300"
                  >
                    {generateSubtitles.isPending ? 'Generating...' : 'Generate AI Subtitles'}
                  </Button>
                </div>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Trailer Modal */}
      {video.trailer_youtube_id && (
        <TrailerModal
          isOpen={showTrailer}
          onClose={() => setShowTrailer(false)}
          youtubeId={video.trailer_youtube_id}
          title={video.title}
        />
      )}
    </div>
  );
};

export default Details;