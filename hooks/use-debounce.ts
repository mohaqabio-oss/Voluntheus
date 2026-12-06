"use client";

import { useState, useEffect } from "react";

/**
 * Custom hook to debounce any value across user input fields.
 * Prevents rapid API re-fetching and excessive UI re-renders on keystrokes.
 *
 * @param value The value to debounce (e.g. search query string)
 * @param delay The delay in milliseconds (default: 300ms)
 * @returns The debounced value
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
