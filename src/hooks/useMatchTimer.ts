import { useState, useEffect, useRef, useCallback } from 'react';

export function useMatchTimer(initialMinute = 0) {
  const [elapsedSeconds, setElapsedSeconds] = useState(initialMinute * 60);
  const [isRunning, setIsRunning] = useState(false);
  const startTimestampRef = useRef<number | null>(null);
  const pausedOffsetRef = useRef(initialMinute * 60 * 1000);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      if (startTimestampRef.current !== null) {
        const elapsed = Date.now() - startTimestampRef.current + pausedOffsetRef.current;
        setElapsedSeconds(Math.floor(elapsed / 1000));
      }
    }, 500);
    return () => clearInterval(id);
  }, [isRunning]);

  const start = useCallback(() => {
    startTimestampRef.current = Date.now();
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    if (startTimestampRef.current !== null) {
      pausedOffsetRef.current += Date.now() - startTimestampRef.current;
      startTimestampRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const resume = useCallback(() => {
    startTimestampRef.current = Date.now();
    setIsRunning(true);
  }, []);

  const reset = useCallback((fromMinute = 0) => {
    pausedOffsetRef.current = fromMinute * 60 * 1000;
    startTimestampRef.current = null;
    setElapsedSeconds(fromMinute * 60);
    setIsRunning(false);
  }, []);

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);

  return { elapsedSeconds, elapsedMinutes, isRunning, start, pause, resume, reset };
}
