import React from 'react';

interface CaptionProps {
  /** What the figure shows, e.g. `Open postings by company`. */
  title: string;
  /** An id for the title, so the table or chart below can be named by it. */
  id?: string;
  /** Controls for the right side, e.g. the table controls or the range tabs. */
  children?: React.ReactNode;
}

/**
 * The caption row above a table or chart: the title, with any controls on the right.
 * @param props - The title, its id, and any right-side controls
 * @returns The caption row
 */
export const Caption: React.FC<CaptionProps> = ({ title, id, children }) => (
  <div className="mb-3.5 flex min-h-[34px] flex-wrap items-center justify-between gap-x-6 gap-y-3 print:break-after-avoid print:break-inside-avoid">
    <h2 id={id} className="text-[15px] font-medium tracking-[-0.005em]">{title}</h2>
    {children}
  </div>
);
