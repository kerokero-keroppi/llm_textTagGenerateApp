import { useEffect, useRef, useCallback, useState } from 'react';

interface UseAutoSaveOptions {
  delay?: number; // ミリ秒（デフォルト: 2000ms = 2秒）
  onSave: () => void;
}

export function useAutoSave(data: any, options: UseAutoSaveOptions) {
  const { delay = 2000, onSave } = options;
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const dataRef = useRef(data);
  const isInitialMount = useRef(true);

  // データが変更されたかチェック
  const hasChanged = JSON.stringify(dataRef.current) !== JSON.stringify(data);

  const save = useCallback(async () => {
    setIsSaving(true);
    try {
      await onSave();
      setLastSaved(new Date());
      dataRef.current = data;
    } catch (error) {
      console.error('Auto save failed:', error);
    } finally {
      setIsSaving(false);
    }
  }, [data, onSave]);

  const resetTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    
    if (hasChanged && !isInitialMount.current) {
      timerRef.current = setTimeout(() => {
        save();
      }, delay);
    }
  }, [hasChanged, save, delay]);

  // データ変更を監視
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      dataRef.current = data;
      return;
    }

    resetTimer();

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [data, resetTimer]);

  // 手動保存
  const forceSave = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (hasChanged) {
      save();
    }
  }, [hasChanged, save]);

  // 残り時間を計算（デバッグ用）
  const [timeUntilSave, setTimeUntilSave] = useState(0);

  useEffect(() => {
    if (!hasChanged || isSaving) {
      setTimeUntilSave(0);
      return;
    }

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, delay - elapsed);
      setTimeUntilSave(remaining);
      
      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [hasChanged, delay, isSaving]);

  return {
    isSaving,
    lastSaved,
    hasUnsavedChanges: hasChanged,
    forceSave,
    timeUntilSave,
  };
}