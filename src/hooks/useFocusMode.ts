import { useCallback, useEffect, useState } from 'react';

export interface UseFocusModeOptions {
  isModalOpen?: boolean;
  initialFocusMode?: boolean;
}

export interface UseFocusModeResult {
  isFocusMode: boolean;
  setFocusMode: (next: boolean | ((prev: boolean) => boolean)) => void;
  toggleFocusMode: () => void;
}

function hasOpenModalDialog(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  return Boolean(
    document.querySelector('[role="dialog"], dialog[open], [aria-modal="true"]'),
  );
}

/**
 * Manages distraction-free Focus Reading Mode and exits on `Escape` when
 * no modal or dialog is currently open.
 */
export function useFocusMode(
  options?: UseFocusModeOptions | boolean,
): UseFocusModeResult {
  const isModalOpen =
    typeof options === 'boolean' ? options : Boolean(options?.isModalOpen);
  const initialFocusMode =
    typeof options === 'boolean' ? false : Boolean(options?.initialFocusMode);

  const [isFocusMode, setIsFocusMode] = useState<boolean>(initialFocusMode);

  const setFocusMode = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setIsFocusMode((prev) =>
        typeof next === 'function' ? next(prev) : next,
      );
    },
    [],
  );

  const toggleFocusMode = useCallback(() => {
    setIsFocusMode((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!isFocusMode || typeof window === 'undefined') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      if (isModalOpen || hasOpenModalDialog()) {
        return;
      }
      setIsFocusMode(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFocusMode, isModalOpen]);

  return {
    isFocusMode,
    setFocusMode,
    toggleFocusMode,
  };
}
