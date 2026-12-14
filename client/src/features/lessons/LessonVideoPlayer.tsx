import {
  Captions,
  Film,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Card } from '../../components/ui/Card';
import type { VideoAssetData } from '../../types/learning';

interface LessonVideoPlayerProps {
  videoAsset: VideoAssetData;
  initialPositionSeconds?: number;
  onProgressSave?: (positionSeconds: number, completed: boolean) => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LessonVideoPlayer({
  videoAsset,
  initialPositionSeconds = 0,
  onProgressSave,
}: LessonVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastSavedRef = useRef<number>(initialPositionSeconds);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(initialPositionSeconds);
  const [durationSeconds, setDurationSeconds] = useState(
    videoAsset.durationSeconds ?? 0,
  );
  const [isMuted, setIsMuted] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(Boolean(videoAsset.hasCaptions));
  const [speedIndex, setSpeedIndex] = useState(0);

  const speed = SPEED_OPTIONS[speedIndex];
  const hasRealVideo = Boolean(videoAsset.url);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !hasRealVideo) return;
    if (initialPositionSeconds > 0 && el.readyState >= 1) {
      el.currentTime = initialPositionSeconds;
    }
  }, [hasRealVideo, initialPositionSeconds]);

  const togglePlay = async () => {
    const el = videoRef.current;
    if (!el || !hasRealVideo) return;
    if (el.paused) {
      await el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
      onProgressSave?.(Math.floor(el.currentTime), false);
    }
  };

  const handleSeek = (nextSec: number) => {
    setCurrentSeconds(nextSec);
    if (videoRef.current) {
      videoRef.current.currentTime = nextSec;
    }
  };

  const handleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (el.requestFullscreen) {
      await el.requestFullscreen();
    }
  };

  if (!hasRealVideo) {
    return (
      <Card variant="surface" className="p-6 text-center space-y-2">
        <Film
          className="mx-auto h-8 w-8 text-[var(--text-secondary)]"
          aria-hidden="true"
        />
        <p className="text-[15px] font-semibold text-[var(--text-primary)]">
          {videoAsset.title || 'فيديو الدرس غير مضاف بعد'}
        </p>
        <p className="text-[13px] text-[var(--text-secondary)]">
          يمكن لمدير المنصة رفع فيديو الدرس أو ربط رابط خارجي من لوحة التحكم (CMS) دون تعديل الكود.
        </p>
      </Card>
    );
  }

  return (
    <div ref={containerRef}>
      <Card variant="surface" className="overflow-hidden">
        <div className="relative aspect-video bg-black">
          <video
            ref={videoRef}
            src={videoAsset.url ?? undefined}
            poster={videoAsset.thumbnailUrl ?? undefined}
            muted={isMuted}
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              const dur = Math.floor(e.currentTarget.duration || 0);
              if (dur > 0) setDurationSeconds(dur);
              if (initialPositionSeconds > 0 && initialPositionSeconds < dur) {
                e.currentTarget.currentTime = initialPositionSeconds;
              }
            }}
            onTimeUpdate={(e) => {
              const cur = Math.floor(e.currentTarget.currentTime);
              setCurrentSeconds(cur);
              if (Math.abs(cur - lastSavedRef.current) >= 10) {
                lastSavedRef.current = cur;
                onProgressSave?.(cur, false);
              }
            }}
            onEnded={(e) => {
              setIsPlaying(false);
              const dur = Math.floor(e.currentTarget.duration || currentSeconds);
              onProgressSave?.(dur, true);
            }}
            onClick={() => void togglePlay()}
            className="h-full w-full object-contain cursor-pointer"
          >
            {videoAsset.captionsUrl && captionsOn ? (
              <track
                kind="captions"
                src={videoAsset.captionsUrl}
                srcLang="ar"
                label="العربية"
                default
              />
            ) : null}
          </video>
        </div>

        <div className="border-t border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3 space-y-2">
          <input
            type="range"
            min={0}
            max={Math.max(durationSeconds, 1)}
            value={Math.min(currentSeconds, Math.max(durationSeconds, 1))}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="التحكم في موضع الفيديو"
            className="w-full accent-[var(--color-mint)] cursor-pointer"
          />

          <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void togglePlay()}
                aria-label={isPlaying ? 'إيقاف' : 'تشغيل'}
                className="rounded-lg p-1.5 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                className="rounded-lg p-1.5 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <span className="tabular-nums font-code text-[12px]">
                {formatSeconds(currentSeconds)} / {formatSeconds(durationSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSpeedIndex((i) => (i + 1) % SPEED_OPTIONS.length)
                }
                aria-label="سرعة التشغيل"
                className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-semibold hover:text-[var(--text-primary)] cursor-pointer"
              >
                {speed}x
              </button>
              {videoAsset.captionsUrl ? (
                <button
                  type="button"
                  onClick={() => setCaptionsOn((c) => !c)}
                  aria-label="الترجمة النصية"
                  aria-pressed={captionsOn}
                  className={[
                    'rounded-lg p-1.5 transition-colors cursor-pointer',
                    captionsOn
                      ? 'text-[var(--color-mint)] bg-[var(--color-mint-soft)]'
                      : 'hover:bg-[var(--bg-elevated)]',
                  ].join(' ')}
                >
                  <Captions className="h-4 w-4" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void handleFullscreen()}
                aria-label="ملء الشاشة"
                className="rounded-lg p-1.5 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
