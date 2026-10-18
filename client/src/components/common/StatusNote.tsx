import React from 'react';

import { useSlowLoad } from '../../hooks/useSlowLoad';

/** The line a screen shows while its data is on its way. */
const LOADING_TEXT = 'Reading the release.';

interface StatusNoteProps {
  /** The screen's name, its visually hidden heading while the status line stands in for it. */
  title: string;
  /** True while the screen's data is loading; the line stays empty until the load turns slow. */
  loading: boolean;
  /** The reader-safe error from a failed load, or null. */
  error: string | null;
}

/**
 * A centred status line for a screen's loading and error states, announced to assistive technology.
 * @param props - The screen's name, whether it is loading, and its error if the load failed
 * @returns The status line under a hidden heading: empty until a load runs past `LOADING_DELAY_MS`, an error at once
 */
export const StatusNote: React.FC<StatusNoteProps> = ({ title, loading, error }) => {
  const slow = useSlowLoad(loading);
  const text = loading ? (slow ? LOADING_TEXT : '') : (error ?? 'Something went wrong.');

  // The live region stays mounted while empty, so its text is announced when it arrives, and its line keeps its height
  // so nothing below moves.
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <p role="status" className="flex flex-1 items-center justify-center px-5 py-24 text-center text-[14px] leading-[1.6] text-ink-2">
        <span className="min-h-[1.6em] max-w-[448px]">{text}</span>
      </p>
    </>
  );
};
