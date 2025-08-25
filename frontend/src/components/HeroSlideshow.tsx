import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Plus, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Video } from '@/types';
// import ReactPlayer from 'react-player';

interface HeroSlideshowProps {
  videos: Video[];
  onWatchNow: (video: Video) => void;
  onDetails: (video: Video) => void;
  onWatchLater: (video: Video) => void;
}

export const HeroSlideshow = ({ videos, onWatchNow, onDetails, onWatchLater }: HeroSlideshowProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);

  const currentVideo = videos[currentIndex];

  // Auto-rotate slides
  useEffect(() => {
    if (!isHovered && videos.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % videos.length);
      }, 7000);
      return () => clearInterval(interval);
    }
  }, [isHovered, videos.length]);

  // Show trailer on hover
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isHovered && currentVideo?.trailer_youtube_id) {
      timer = setTimeout(() => {
        setShowTrailer(true);
      }, 1000);
    } else {
      setShowTrailer(false);
    }
    return () => clearTimeout(timer);
  }, [isHovered, currentVideo?.trailer_youtube_id]);

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % videos.length);
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + videos.length) % videos.length);

  if (!videos.length) return null;

  return (
    <div className="relative h-screen overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="absolute inset-0"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Background Image */}
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url(${currentVideo.backdrop_url || currentVideo.poster_url || '/placeholder.svg'})`
            }}
          />
          
          {/* Gradient Overlay */}
          <div className="absolute inset-0 hero-overlay" />
          
          {/* Trailer Video */}
          {showTrailer && currentVideo.trailer_youtube_id && (
            <div className="absolute inset-0 z-10">
              <iframe
                src={`https://www.youtube.com/embed/${currentVideo.trailer_youtube_id}?autoplay=1&mute=1&controls=0&rel=0&fs=0&modestbranding=1`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          
          {/* Content */}
          <div className="relative z-20 flex items-center h-full px-8 md:px-16 lg:px-24">
            <div className="max-w-2xl space-y-6">
               <motion.h1 
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight bg-gradient-accent bg-clip-text text-transparent drop-shadow-2xl"
              >
                {currentVideo.title}
              </motion.h1>
              
              <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="flex items-center space-x-4 text-sm md:text-base text-muted-foreground"
              >
                {currentVideo.year && <span>{currentVideo.year}</span>}
                {currentVideo.duration && <span>• {Math.floor(currentVideo.duration / 60)}h {currentVideo.duration % 60}m</span>}
                <span className="capitalize">• {currentVideo.type}</span>
              </motion.div>
              
              {currentVideo.overview && (
                <motion.p 
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="text-base md:text-lg text-foreground/90 line-clamp-3 max-w-lg"
                >
                  {currentVideo.overview}
                </motion.p>
              )}
              
              <motion.div 
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="flex items-center space-x-4"
              >
                <Button 
                  size="lg" 
                  onClick={() => onWatchNow(currentVideo)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 py-3 h-auto btn-glow-primary transition-all duration-300"
                >
                  <Play className="w-5 h-5 mr-2" />
                  Watch Now
                </Button>
                
                <Button 
                  size="lg" 
                  variant="secondary"
                  onClick={() => onDetails(currentVideo)}
                  className="glass hover:glass-strong hover:shadow-glow-blue text-foreground font-semibold px-8 py-3 h-auto transition-all duration-300"
                >
                  <Info className="w-5 h-5 mr-2" />
                  Details
                </Button>
                
                <Button
                  size="lg"
                  variant="ghost"
                  onClick={() => onWatchLater(currentVideo)}
                  className="glass hover:glass-strong hover:shadow-glow-crimson hover:border-accent text-foreground p-3 h-auto transition-all duration-300"
                >
                  <Plus className="w-5 h-5" />
                </Button>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      
      {/* Navigation Arrows */}
      {videos.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 glass hover:glass-strong text-foreground/80 hover:text-foreground w-12 h-12"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 glass hover:glass-strong text-foreground/80 hover:text-foreground w-12 h-12"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>
        </>
      )}
      
      {/* Slide Indicators */}
      {videos.length > 1 && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex space-x-2">
          {videos.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                index === currentIndex 
                  ? 'bg-primary w-8' 
                  : 'bg-foreground/30 hover:bg-foreground/50'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};