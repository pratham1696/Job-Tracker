import { useEffect, useCallback } from 'react';

interface KeyboardHandlers {
  onNewJob: () => void;
  onFocusSearch: () => void;
  onEscape: () => void;
  onShowShortcuts: () => void;
}

export function useKeyboard(handlers: KeyboardHandlers, enabled = true) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      if (event.key === 'Escape') {
        handlers.onEscape();
        return;
      }

      if (isInput) return;

      switch (event.key) {
        case 'n':
        case 'N':
          event.preventDefault();
          handlers.onNewJob();
          break;
        case 'f':
        case 'F':
          event.preventDefault();
          handlers.onFocusSearch();
          break;
        case '/':
          event.preventDefault();
          handlers.onFocusSearch();
          break;
        case '?':
          event.preventDefault();
          handlers.onShowShortcuts();
          break;
        default:
          break;
      }
    },
    [handlers]
  );

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, enabled]);
}
