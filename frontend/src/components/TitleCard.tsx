import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, Plus, Check } from "lucide-react";
import { Video } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TitleCardProps {
  video: Video;
  onPlay: (video: Video) => void;
  onDetails: (video: Video) => void;
  onWatchLater: (video: Video) => void;
  isInWatchLater?: boolean;
  showProgress?: number; // 0-100
}

export const TitleCard = ({
  video,
  onPlay,
  onDetails,
  onWatchLater,
  isInWatchLater = false,
  showProgress,
}: TitleCardProps) => {
  const API_URL = import.meta.env.VITE_API_URL; // e.g. http://127.0.0.1:8000

  const [hovered, setHovered] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [inView, setInView] = useState(true);

  const timerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Only play when the card is on screen
  useEffect(() => {
    if (!cardRef.current) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => setInView(e.isIntersecting)),
      { threshold: 0.25 }
    );
    io.observe(cardRef.current);
    return () => io.disconnect();
  }, []);

  // Debounced hover (500ms) with cleanup
  useEffect(() => {
    if (hovered) {
      timerRef.current = window.setTimeout(() => setShowPreview(true), 500);
    } else {
      setShowPreview(false);
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [hovered]);

  const previewSrc = video.hover_preview_url
    ? `${API_URL}/${video.hover_preview_url.replace(/^\//, "")}`
    : undefined;

  const canPlay = hovered && showPreview && inView && !!previewSrc;

  return (
    <motion.div
      ref={cardRef}
      className="group relative cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-transparent glass group-hover:border-primary group-hover:shadow-card-hover">
        {/* Poster / Backdrop (z-0) */}
        <div
          className={`absolute inset-0 z-0 bg-cover bg-center bg-no-repeat transition-transform duration-500 ${
            canPlay ? "opacity-0" : "opacity-100 group-hover:scale-110"
          }`}
          style={{
            backgroundImage: `url(${
              video.backdrop_url || video.poster_url || "/placeholder.svg"
            })`,
          }}
        />

        {/* Local preview on hover (z-10) */}
        {canPlay && (
          <video
            className="absolute inset-0 z-10 h-full w-full object-cover pointer-events-none"
            src={previewSrc}
            muted
            autoPlay
            loop
            playsInline
            preload="metadata"
            crossOrigin="anonymous"
          />
        )}

        {/* Gradient (z-20) */}
        <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-t from-black/40 via-black/10 to-transparent" />

        {/* Progress Bar (z-30) */}
        {showProgress !== undefined && showProgress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 z-30 h-1 bg-muted/30">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${showProgress}%` }}
            />
          </div>
        )}

        {/* Content (z-30) */}
        <div className="absolute inset-0 z-30 p-4 flex flex-col justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="flex flex-wrap gap-1">
            {(video.categories || []).slice(0, 2).map((c) => (
              <Badge key={c} variant="secondary" className="text-xs">
                {c}
              </Badge>
            ))}
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="font-semibold text-sm leading-tight line-clamp-2">
                {video.title}
              </h3>
              <div className="flex items-center text-xs text-muted-foreground mt-1 space-x-2">
                {video.year && <span>{video.year}</span>}
                {video.duration && (
                  <>
                    <span>•</span>
                    <span>
                      {Math.floor(video.duration / 60)}h {video.duration % 60}m
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlay(video);
                }}
                className="bg-primary hover:bg-primary/90 text-primary-foreground h-8 px-3 btn-glow-primary transition-all duration-300"
              >
                <Play className="w-3 h-3 mr-1" />
                Play
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  onWatchLater(video);
                }}
                className="glass hover:glass-strong text-foreground h-8 w-8 p-0 hover:shadow-glow-crimson hover:border-accent transition-all duration-300"
              >
                {isInWatchLater ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Click overlay for details (z-40) */}
        <div className="absolute inset-0 z-40" onClick={() => onDetails(video)} />
      </div>
    </motion.div>
  );
};
