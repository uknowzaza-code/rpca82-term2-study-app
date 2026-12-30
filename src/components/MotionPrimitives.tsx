import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { BookOpenCheck, Minimize2, Moon, Sun, type LucideIcon } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { useSpringValue } from '../hooks/useSpringValue';
import {
  createSpring,
  prefersReducedMotion,
  type SpringPreset,
} from '../utils/d3motion';

export interface SpringCounterProps {
  value: number;
  format?: (val: number) => string;
  preset?: SpringPreset;
  suffix?: string;
  className?: string;
}

/**
 * Animated numeric counter driven by D3 Motion spring physics with
 * tabular numerals (.tnum) to prevent horizontal digit jitter.
 */
export function SpringCounter({
  value,
  format,
  preset = 'settle',
  suffix = '',
  className = '',
}: SpringCounterProps) {
  const springVal = useSpringValue(value, preset);
  const rounded = Math.round(springVal);
  const display = format ? format(springVal) : `${rounded}${suffix}`;

  return <span className={`tnum ${className}`}>{display}</span>;
}

/**
 * Custom engraved RPCA 82 Legal Seal crest (inline SVG, crisp architectural linework).
 */
export function RpcaSealMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="2.5"
        fill="var(--signal-primary)"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
      />
      <rect
        x="4.5"
        y="4.5"
        width="31"
        height="31"
        rx="1.5"
        stroke="var(--text-inverse)"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />
      {/* Engraved Balance Scale */}
      <line
        x1="20"
        y1="9"
        x2="20"
        y2="29"
        stroke="var(--text-inverse)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="12"
        y1="14"
        x2="28"
        y2="14"
        stroke="var(--text-inverse)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M12 14L9.2 21.5H14.8L12 14Z"
        stroke="var(--text-inverse)"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M28 14L25.2 21.5H30.8L28 14Z"
        stroke="var(--text-inverse)"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <line
        x1="15.5"
        y1="29"
        x2="24.5"
        y2="29"
        stroke="var(--text-inverse)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="20" cy="10.2" r="1.4" fill="var(--text-inverse)" />
    </svg>
  );
}

export interface RubberTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
  badge?: string;
}

export interface RubberTabsProps<T extends string = string> {
  tabs: ReadonlyArray<RubberTabItem<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
}

interface PillRect {
  left: number;
  top: number;
  width: number;
  height: number;
  ready: boolean;
}

/**
 * Architectural segmented tab switcher with a rubber-band sliding plate powered by
 * dual-edge D3 Motion springs (`lead` + `trail`).
 */
export function RubberTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'สลับมุมมอง',
  size = 'md',
  className = '',
}: RubberTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<T, HTMLButtonElement>>(new Map());
  const prevIndexRef = useRef<number>(-1);

  const [pillRect, setPillRect] = useState<PillRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const leftSpringRef = useRef(createSpring(0, 'lead'));
  const rightSpringRef = useRef(createSpring(0, 'trail'));
  const topSpringRef = useRef(createSpring(0, 'soft'));
  const heightSpringRef = useRef(createSpring(0, 'soft'));
  const hasMountedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const measureTarget = useCallback(() => {
    const activeBtn = buttonRefs.current.get(activeTab);
    if (!activeBtn) {
      return null;
    }
    return {
      left: activeBtn.offsetLeft,
      top: activeBtn.offsetTop,
      width: activeBtn.offsetWidth,
      height: activeBtn.offsetHeight,
    };
  }, [activeTab]);

  useLayoutEffect(() => {
    const target = measureTarget();
    if (!target) {
      return;
    }

    const activeIdx = tabs.findIndex((t) => t.id === activeTab);
    const prevIdx = prevIndexRef.current;
    prevIndexRef.current = activeIdx;

    const movingRight = prevIdx !== -1 && activeIdx > prevIdx;
    const movingLeft = prevIdx !== -1 && activeIdx < prevIdx;

    const noAnim =
      !hasMountedRef.current ||
      prefersReducedMotion() ||
      typeof requestAnimationFrame !== 'function' ||
      typeof cancelAnimationFrame !== 'function' ||
      target.width === 0;

    if (noAnim) {
      hasMountedRef.current = true;
      leftSpringRef.current.snap(target.left);
      rightSpringRef.current.snap(target.left + target.width);
      topSpringRef.current.snap(target.top);
      heightSpringRef.current.snap(target.height);
      setPillRect({ ...target, ready: true });
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const targetRight = target.left + target.width;
    leftSpringRef.current.setTarget(
      target.left,
      movingLeft ? 'lead' : movingRight ? 'trail' : 'settle',
    );
    rightSpringRef.current.setTarget(
      targetRight,
      movingRight ? 'lead' : movingLeft ? 'trail' : 'settle',
    );
    topSpringRef.current.setTarget(target.top, 'soft');
    heightSpringRef.current.setTarget(target.height, 'soft');

    let lastTime: number | null = null;
    const tick = (now: number) => {
      if (prefersReducedMotion()) {
        leftSpringRef.current.snap(target.left);
        rightSpringRef.current.snap(targetRight);
        topSpringRef.current.snap(target.top);
        heightSpringRef.current.snap(target.height);
        setPillRect({ ...target, ready: true });
        rafRef.current = null;
        return;
      }

      const rawDt = lastTime === null ? 1 / 60 : (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 1 / 240), 0.05);

      const nextLeft = leftSpringRef.current.step(dt);
      const nextRight = rightSpringRef.current.step(dt);
      const nextTop = topSpringRef.current.step(dt);
      const nextHeight = heightSpringRef.current.step(dt);

      const settled =
        leftSpringRef.current.isSettled(0.25) &&
        rightSpringRef.current.isSettled(0.25) &&
        topSpringRef.current.isSettled(0.25) &&
        heightSpringRef.current.isSettled(0.25);

      if (settled) {
        leftSpringRef.current.snap(target.left);
        rightSpringRef.current.snap(targetRight);
        topSpringRef.current.snap(target.top);
        heightSpringRef.current.snap(target.height);
        setPillRect({ ...target, ready: true });
        rafRef.current = null;
        return;
      }

      setPillRect({
        left: nextLeft,
        top: nextTop,
        width: Math.max(24, nextRight - nextLeft),
        height: Math.max(20, nextHeight),
        ready: true,
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeTab, tabs, measureTarget]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      const target = measureTarget();
      if (!target) {
        return;
      }
      leftSpringRef.current.snap(target.left);
      rightSpringRef.current.snap(target.left + target.width);
      topSpringRef.current.snap(target.top);
      heightSpringRef.current.snap(target.height);
      setPillRect({ ...target, ready: true });
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [measureTarget]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length <= 1) {
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = tabs[(index + 1) % tabs.length];
      if (next) {
        onChange(next.id);
        buttonRefs.current.get(next.id)?.focus();
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = tabs[(index - 1 + tabs.length) % tabs.length];
      if (prev) {
        onChange(prev.id);
        buttonRefs.current.get(prev.id)?.focus();
      }
    }
  };

  const padClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm';

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--r-panel)] bg-[var(--bg-tray)] border border-[var(--border-medium)] ${className}`}
    >
      {pillRect.ready && pillRect.width > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 rounded-[var(--r-tile)] bg-[var(--bg-card)] border border-[var(--border-strong)]"
          style={{
            transform: `translate3d(${pillRect.left}px, ${pillRect.top}px, 0)`,
            width: `${pillRect.width}px`,
            height: `${pillRect.height}px`,
          }}
        />
      )}

      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              if (el) {
                buttonRefs.current.set(tab.id, el);
              } else {
                buttonRefs.current.delete(tab.id);
              }
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative z-10 inline-flex items-center gap-2 rounded-[var(--r-tile)] font-medium transition-colors cursor-pointer ${padClass} ${
              isActive
                ? 'text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {Icon && (
              <Icon
                className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                  isActive
                    ? 'text-[var(--accent-crimson)]'
                    : 'text-[var(--text-muted)]'
                }`}
              />
            )}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`tnum px-1.5 py-0.25 rounded-[var(--r-sm)] text-[11px] font-mono font-semibold ${
                  isActive
                    ? 'bg-[var(--signal-subtle)] text-[var(--signal-text)]'
                    : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
                }`}
              >
                {tab.count}
              </span>
            )}
            {tab.badge && (
              <span className="tnum px-1.5 py-0.25 rounded-[var(--r-sm)] text-[10px] font-mono font-semibold bg-[var(--accent-crimson-subtle)] text-[var(--accent-crimson-text)] border border-[var(--accent-crimson)]/35">
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Light (Archival Paper) / Dark (Night Chambers) theme toggle button.
 */
export function ThemeToggle({
  theme,
  onToggle,
  compact = false,
  className = '',
}: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isDark}
      aria-label={isDark ? 'สลับเป็นโหมดสว่าง (กระดาษถนอมสายตา)' : 'สลับเป็นโหมดมืด (ห้องอ่านกลางคืน)'}
      title={isDark ? 'โหมดสว่าง (Archival Paper)' : 'โหมดมืด (Night Chambers)'}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--r-tile)] border border-[var(--border-medium)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer ${className}`}
    >
      <span className="relative w-4 h-4 flex items-center justify-center">
        <Sun
          className={`w-4 h-4 absolute transition-all duration-200 ${
            isDark ? 'opacity-0 scale-75 rotate-45' : 'opacity-100 scale-100 rotate-0 text-[var(--accent-brass)]'
          }`}
        />
        <Moon
          className={`w-4 h-4 absolute transition-all duration-200 ${
            isDark ? 'opacity-100 scale-100 rotate-0 text-[var(--signal-primary)]' : 'opacity-0 scale-75 -rotate-45'
          }`}
        />
      </span>
      {!compact && <span>{isDark ? 'โหมดมืด' : 'โหมดสว่าง'}</span>}
    </button>
  );
}

export interface FocusToggleProps {
  isFocusMode: boolean;
  onToggle: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Focus Reading Mode toggle : collapses chrome and quiets distractions.
 */
export function FocusToggle({
  isFocusMode,
  onToggle,
  compact = false,
  className = '',
}: FocusToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isFocusMode}
      aria-label={
        isFocusMode
          ? 'ออกจากโหมดโฟกัสการอ่าน (Esc)'
          : 'เปิดโหมดโฟกัสการอ่าน (ซ่อนแถบข้าง)'
      }
      title={isFocusMode ? 'ออกจากโหมดโฟกัส (Esc)' : 'โหมดโฟกัสการอ่าน'}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--r-tile)] border text-xs font-medium transition-colors cursor-pointer ${
        isFocusMode
          ? 'bg-[var(--signal-primary)] text-[var(--text-inverse)] border-[var(--border-strong)]'
          : 'bg-[var(--bg-card)] border-[var(--border-medium)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
      } ${className}`}
    >
      {isFocusMode ? (
        <Minimize2 className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <BookOpenCheck className="w-3.5 h-3.5 shrink-0" />
      )}
      {!compact && (
        <span>{isFocusMode ? 'ออกโฟกัส (Esc)' : 'โหมดโฟกัส'}</span>
      )}
    </button>
  );
}
