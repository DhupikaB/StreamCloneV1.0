import { useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/useApi";
import { Skeleton } from "@/components/ui/skeleton";

const Watch = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: video, isLoading } = useTitle(id!);

  // throttle localStorage writes to once per 5s bucket
  const lastSavedBucketRef = useRef<number>(-1);

  const initialTime = useMemo(() => {
    if (!id) return 0;
    try {
      const stored = localStorage.getItem("video-progress");
      if (!stored) return 0;
      const progress = JSON.parse(stored);
      const t = Number(progress?.[id]?.currentTime ?? 0);
      return Number.isFinite(t) ? t : 0;
    } catch {
      return 0;
    }
  }, [id]);

  const handleProgress = (currentTime: number, duration: number) => {
    if (!id) return;

    // Save once per 5-second "bucket"
    const sec = Math.floor(currentTime);
    const bucket = Math.floor(sec / 5);
    if (bucket === lastSavedBucketRef.current) return;
    lastSavedBucketRef.current = bucket;

    try {
      const stored = localStorage.getItem("video-progress") || "{}";
      const progress = JSON.parse(stored);
      progress[id] = {
        currentTime,
        duration,
        watchedAt: new Date().toISOString(),
      };
      localStorage.setItem("video-progress", JSON.stringify(progress));
    } catch (error) {
      console.error("Failed to save progress:", error);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleBack();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!id) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center text-foreground">
          <h1 className="text-2xl font-bold mb-4">Missing video id</h1>
          <Button onClick={handleBack} variant="outline" className="glass border-glass-border hover:shadow-glow-blue">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-full max-w-6xl aspect-video">
          <Skeleton className="w-full h-full bg-glass" />
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center text-foreground">
          <h1 className="text-2xl font-bold mb-4">Video not found</h1>
          <Button onClick={handleBack} variant="outline" className="glass border-glass-border hover:shadow-glow-blue">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      {/* Back Button */}
      <div className="absolute top-4 left-4 z-50">
        <Button
          onClick={handleBack}
          variant="ghost"
          size="icon"
          className="text-foreground hover:bg-glass hover:shadow-glow-blue transition-all duration-300"
          aria-label="Go back"
        >
          <ArrowLeft className="w-6 h-6" />
        </Button>
      </div>

      {/* Video Player */}
      <div className="w-full h-screen">
        <VideoPlayer
          videoId={id}
          onProgress={handleProgress}
          initialTime={initialTime}
        />
      </div>

      {/* Video Info Overlay (doesn't block clicks) */}
      <div className="pointer-events-none absolute bottom-20 left-8 text-foreground z-40 max-w-md">
        <h1 className="text-2xl font-bold mb-2 bg-gradient-accent bg-clip-text text-transparent">
          {video.title}
        </h1>
        {video.year && (
          <p className="text-muted-foreground">
            {video.year} • {video.type === "movie" ? "Movie" : "TV Show"}
          </p>
        )}
      </div>
    </div>
  );
};

export default Watch;
