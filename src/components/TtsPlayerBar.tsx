import {
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
} from 'lucide-react';
import type {
  ThaiTtsController,
  TtsPlaylistItem,
  TtsSpeed,
} from '../hooks/useThaiTts';

interface TtsPlayerBarProps {
  tts: ThaiTtsController;
  items: TtsPlaylistItem[];
  startIndex?: number;
  idleLabel?: string;
  compact?: boolean;
}

const SPEEDS: TtsSpeed[] = [0.8, 1, 1.25, 1.5];

export function TtsPlayerBar({
  tts,
  items,
  startIndex = 0,
  idleLabel = 'ฟังเสียงอ่าน (ไทย)',
  compact = false,
}: TtsPlayerBarProps) {
  if (!tts.isSupported || items.length === 0) {
    return null;
  }

  const isPlaylist = items.length > 1;

  const handlePrimaryPlay = () => {
    if (!tts.isSpeaking) {
      tts.startPlaylist(items, startIndex);
      return;
    }
    tts.togglePause();
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 border border-[var(--border-medium)] bg-[var(--bg-tray)] ${
        compact ? 'px-2.5 py-1.5 rounded-[var(--r-tile)]' : 'px-3.5 py-2.5 rounded-[var(--r-panel)]'
      }`}
      aria-label="เครื่องเล่นเสียงอ่านภาษาไทย"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={handlePrimaryPlay}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold border transition-colors cursor-pointer ${
            tts.isSpeaking && !tts.isPaused
              ? 'bg-[var(--accent-crimson)] text-[#FAF6EC] border-[var(--accent-crimson)]'
              : 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-[var(--border-strong)] hover:opacity-90'
          }`}
          aria-label={
            tts.isSpeaking
              ? tts.isPaused
                ? 'เล่นเสียงอ่านต่อ'
                : 'พักเสียงอ่าน'
              : idleLabel
          }
        >
          {tts.isSpeaking && !tts.isPaused ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          <span>
            {tts.isSpeaking
              ? tts.isPaused
                ? 'เล่นต่อ'
                : 'พักเสียง'
              : idleLabel}
          </span>
        </button>

        {tts.isSpeaking && (
          <>
            {isPlaylist && (
              <>
                <button
                  type="button"
                  onClick={tts.prev}
                  className="p-1.5 border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="รายการก่อนหน้า"
                  title="ก่อนหน้า"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={tts.next}
                  className="p-1.5 border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="รายการถัดไป"
                  title="ถัดไป"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={tts.stop}
              className="p-1.5 border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--accent-crimson-text)] cursor-pointer"
              aria-label="หยุดอ่านออกเสียง"
              title="หยุด"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <div className="flex items-center gap-1.5 pl-1 min-w-0">
          <Volume2 className="w-3.5 h-3.5 text-[var(--accent-brass)] shrink-0" />
          <span className="tnum text-xs text-[var(--text-secondary)] truncate max-w-[220px] sm:max-w-[320px]">
            {tts.isSpeaking
              ? isPlaylist
                ? `(${tts.currentIndex + 1}/${tts.totalItems}) ${tts.currentLabel}`
                : tts.currentLabel
              : isPlaylist
                ? `เพลย์ลิสต์ ${items.length} รายการ (เล่นต่อเนื่องอัตโนมัติ)`
                : 'พร้อมอ่านออกเสียงภาษาไทย'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {isPlaylist && (
          <button
            type="button"
            onClick={() => tts.setLoopPlaylist(!tts.loopPlaylist)}
            aria-pressed={tts.loopPlaylist}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
              tts.loopPlaylist
                ? 'bg-[var(--signal-subtle)] text-[var(--signal-text)] border-[var(--signal-primary)]'
                : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
            title="วนซ้ำเพลย์ลิสต์"
          >
            <Repeat className="w-3 h-3" />
            <span>วนซ้ำ</span>
          </button>
        )}

        <div className="inline-flex items-center border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => tts.setSpeed(s)}
              className={`tnum px-1.5 py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                tts.speed === s
                  ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title={`ความเร็ว ${s}x`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
