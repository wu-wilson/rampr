import React, { useState } from 'react';

import { formatCount, formatPercent } from '../../lib/format';

import { BREAKDOWN_PREVIEW_ROWS } from '../../constants/config';

/** One row of a breakdown: a name, a count, and an optional share. */
export interface BreakdownRow {
  name: string;
  count: number;
  /** Whole-number percent of open postings, shown small after the count. */
  pct?: number;
}

interface BreakdownListProps {
  title: string;
  /** Plural noun for the "See all" link (e.g. `departments`); when given, the title also shows the row count. */
  noun?: string;
  rows: BreakdownRow[];
}

/**
 * One titled column of name and count rows, collapsed to `BREAKDOWN_PREVIEW_ROWS` when given a noun.
 * @param props - The title, the row noun, and the rows
 * @returns The column
 */
export const BreakdownList: React.FC<BreakdownListProps> = ({ title, noun, rows }) => {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded || !noun ? rows : rows.slice(0, BREAKDOWN_PREVIEW_ROWS);

  return (
    <section className="bleed-x md:mx-0">
      <div className="flex items-baseline justify-between border-b border-line gutter-x pb-2.5 text-[14px] font-medium md:px-0 print:break-after-avoid">
        <h2>{title}</h2>
        {noun && (
          <span className="text-[12.5px] font-normal text-ink-3">
            {formatCount(rows.length)} listed
          </span>
        )}
      </div>
      {shown.map((row) => (
        <div key={row.name} className="flex h-[38px] items-center justify-between gap-3 border-b border-line-2 gutter-x text-[13.5px] md:px-0 print:break-inside-avoid">
          <span className="min-w-0 truncate">{row.name}</span>
          <span className="inline-flex items-baseline font-medium">
            {formatCount(row.count)}
            {row.pct !== undefined && <small className="ml-1.5 text-[12.5px] font-normal text-ink-3">{formatPercent(row.pct)}</small>}
          </span>
        </div>
      ))}
      {rows.length === 0 && <p className="border-b border-line-2 gutter-x py-2.5 text-[13.5px] text-ink-3 md:px-0">None listed.</p>}
      {noun && rows.length > BREAKDOWN_PREVIEW_ROWS && (
        <div className="gutter-x pt-1 text-[13px] md:px-0 print:break-before-avoid">
          <button type="button" onClick={() => setExpanded((prev) => !prev)} className="link h-[34px] font-medium print:hidden">
            {expanded ? `Show the first ${BREAKDOWN_PREVIEW_ROWS} ${noun}` : `See all ${formatCount(rows.length)} ${noun}`}
          </button>
          {!expanded && (
            <p className="hidden pt-1.5 text-[12.5px] text-ink-3 print:block">
              The first {BREAKDOWN_PREVIEW_ROWS} of {formatCount(rows.length)} {noun}.
            </p>
          )}
        </div>
      )}
    </section>
  );
};
