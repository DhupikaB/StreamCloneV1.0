import { useRef, useState, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useSubtitles } from "@/hooks/useApi";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  videoId: string;
  onProgress?: (currentTime: number, duration: number) => void;
  initialTime?: number;
}

export const VideoPlayer = ({
  videoId,
  onProgress,
  initialTime = 0,
}: VideoPlayerProps) => {
  const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8010";

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverHideTimer = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialTime);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(false);

  const { data: subtitlesData } = useSubtitles(videoId);

  const abs = (url: string) =>
    `${API_URL}${url.startsWith("/") ? url : `/${url}`}`;

  /* --------------------------------
   * Subtitles helpers (prefer EN)
   * -------------------------------- */
  const setTrackVisibility = (langToShow?: string) => {
    const v = videoRef.current;
    if (!v) return;
    const tracks = v.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      const isTarget =
        (langToShow &&
          t.language?.toLowerCase() === langToShow.toLowerCase()) ||
        (!langToShow && i === 0);
      t.mode = isTarget ? "showing" : "hidden";
    }
  };

  const showEnglishIfPresent = () => {
    const v = videoRef.current;
    if (!v) return;
    const tracks = v.textTracks;
    let hasEN = false;
    for (let i = 0; i < tracks.length; i++) {
      if (tracks[i].language?.toLowerCase() === "en") {
        hasEN = true;
        break;
      }
    }
    setTrackVisibility(hasEN ? "en" : undefined);
  };

  /* --------------------------------
   * Initial seek
   * -------------------------------- */
  useEffect(() => {
    const v = videoRef.current;
    if (v && initialTime > 0) {
      v.currentTime = initialTime;
      setCurrentTime(initialTime);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTime]);

  /* --------------------------------
   * Auto-hide controls while playing
   * -------------------------------- */
  const HIDE_AFTER_MS = 1800;

  const scheduleHide = () => {
    if (hoverHideTimer.current) {
      window.clearTimeout(hoverHideTimer.current);
      hoverHideTimer.current = null;
    }
    if (isPlaying) {
      hoverHideTimer.current = window.setTimeout(() => {
        setShowControls(false);
      }, HIDE_AFTER_MS);
    }
  };

  const onMouseMove = () => {
    setShowControls(true);
    scheduleHide();
  };

  /* --------------------------------
   * Video event listeners
   * -------------------------------- */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onLoadedMeta = () => setDuration(v.duration || 0);
    const onTime = () => {
      setCurrentTime(v.currentTime);
      onProgress?.(v.currentTime, v.duration || 0);
    };
    const onPlay = () => {
      setIsPlaying(true);
      setShowControls(true);
      scheduleHide();
    };
    const onPause = () => {
      setIsPlaying(false);
      // keep controls visible while paused
      if (hoverHideTimer.current) {
        window.clearTimeout(hoverHideTimer.current);
        hoverHideTimer.current = null;
      }
      setShowControls(true);
    };
    const onVol = () => {
      setIsMuted(v.volume === 0 || v.muted);
      setVolume(v.volume);
    };

    v.addEventListener("loadedmetadata", onLoadedMeta);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("volumechange", onVol);

    return () => {
      v.removeEventListener("loadedmetadata", onLoadedMeta);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("volumechange", onVol);
    };
  }, [onProgress, isPlaying]);

  /* --------------------------------
   * Hotkeys
   * -------------------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "c":
        case "C":
          toggleSubtitles();
          break;
        case "ArrowLeft":
          skip(-10);
          break;
        case "ArrowRight":
          skip(10);
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* --------------------------------
   * Track refresh when CC toggled
   * -------------------------------- */
  useEffect(() => {
    if (!showSubtitles) return;
    showEnglishIfPresent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSubtitles, subtitlesData]);

  /* --------------------------------
   * Controls actions
   * -------------------------------- */
  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (v.paused) {
        await v.play();
      } else {
        v.pause();
      }
    } catch {
      // ignore play promise errors (autoplay policies)
    }
  };

  const handleSeek = (vals: number[]) => {
    const t = Math.max(0, Math.min(vals[0], duration || 0));
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
    setCurrentTime(t);
  };

  const handleVolumeChange = (vals: number[]) => {
    const vol = Math.max(0, Math.min(vals[0], 1));
    const v = videoRef.current;
    setVolume(vol);
    if (v) {
      v.volume = vol;
      v.muted = vol === 0;
    }
    setIsMuted(vol === 0);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isMuted) {
      v.muted = false;
      v.volume = volume || 1;
      setIsMuted(false);
    } else {
      v.muted = true;
      setIsMuted(true);
    }
  };

  const skip = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    const t = Math.max(
      0,
      Math.min(v.currentTime + seconds, duration || v.duration || 0)
    );
    v.currentTime = t;
    setCurrentTime(t);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const toggleSubtitles = () => {
    const next = !showSubtitles;
    setShowSubtitles(next);
    if (next) {
      showEnglishIfPresent();
    } else {
      setTrackVisibility(undefined); // hides all (they default to hidden)
    }
  };

  const formatTime = (time: number) => {
    const total = Math.max(0, Math.floor(time || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0
      ? `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      : `${m}:${s.toString().padStart(2, "0")}`;
  };

  const streamSrc = `${API_URL}/stream/${videoId}`;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black group"
      onMouseMove={onMouseMove}
      onMouseEnter={() => {
        setShowControls(true);
        scheduleHide();
      }}
      onMouseLeave={() => setShowControls(false)}
    >
      <video
        ref={videoRef}
        className="w-full h-full"
        src={streamSrc}
        onClick={togglePlay}
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
      >
        {(subtitlesData?.tracks || []).map((track: any, idx: number) => (
          <track
            key={`${track.lang || "xx"}-${idx}`}
            kind="subtitles"
            src={abs(track.url)}
            srcLang={track.lang || "en"}
            label={track.label || (track.lang || "en").toUpperCase()}
            // Prefer English as the default track
            default={track.lang?.toLowerCase() === "en"}
          />
        ))}
      </video>

      {/* Fade overlay (controls background) */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Center Play/Pause – ONLY show when paused OR when controls are visible */}
      {(!isPlaying || showControls) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePlay}
            className="pointer-events-auto w-16 h-16 rounded-full bg-black/50 hover:bg-black/70 text-white transition-opacity"
          >
            {isPlaying ? (
              <Pause className="w-8 h-8" />
            ) : (
              <Play className="w-8 h-8 ml-1" />
            )}
          </Button>
        </div>
      )}

      {/* Bottom controls */}
      <div
        className={cn(
          "pointer-events-none absolute bottom-0 left-0 right-0 p-4 space-y-4 transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0"
        )}
      >
        {/* Progress */}
        <div className="pointer-events-auto">
          <Slider
            value={[currentTime]}
            max={duration || 0}
            step={1}
            onValueChange={handleSeek}
            className="w-full"
          />
        </div>

        <div className="pointer-events-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={togglePlay}
              className="text-white hover:bg-white/20"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => skip(-10)}
              className="text-white hover:bg-white/20"
            >
              <SkipBack className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => skip(10)}
              className="text-white hover:bg-white/20"
            >
              <SkipForward className="w-5 h-5" />
            </Button>

            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleMute}
                className="text-white hover:bg-white/20"
              >
                {isMuted ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </Button>
              <Slider
                value={[isMuted ? 0 : volume]}
                max={1}
                step={0.1}
                onValueChange={handleVolumeChange}
                className="w-20"
              />
            </div>

            <span className="text-white text-sm">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {(subtitlesData?.tracks || []).length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleSubtitles}
                className={cn(
                  "text-white hover:bg-white/20",
                  showSubtitles && "bg-white/20"
                )}
              >
                <span className="text-sm font-bold">CC</span>
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleFullscreen}
              className="text-white hover:bg-white/20"
            >
              <Maximize className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
