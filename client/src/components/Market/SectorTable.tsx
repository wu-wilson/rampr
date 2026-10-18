import React from 'react';

import { Change } from '../common/Change';

import { formatCount, formatShare } from '../../lib/format';

import type { SectorTotal } from '../../types/market';

/** The sector table's columns: sector, postings, share, bar, 7 days. Share and the bar hide on phones but print, the bar narrower on paper under 700px wide. */
const COLUMNS = 'grid-cols-[minmax(0,1fr)_76px_76px] gutter-x md:grid-cols-[minmax(0,1fr)_76px_60px_110px_76px] md:px-4 print:grid-cols-[minmax(0,1fr)_76px_60px_110px_76px] print:[@container(max-width:699px)]:grid-cols-[minmax(0,1fr)_76px_60px_60px_76px]';

interface SectorTableProps {
  /** Sector totals, largest first. */
  sectors: SectorTotal[];
  /** All open postings, the denominator for each sector's share. */
  totalOpen: number;
  /** The id of the caption that names the table. */
  captionId: string;
}

/**
 * The sector table: postings, share of all postings, a bar scaled to the largest sector, and the seven-day change.
 * @param props - The sector totals, the market total, and the caption naming the table
 * @returns The table
 */
export const SectorTable: React.FC<SectorTableProps> = ({ sectors, totalOpen, captionId }) => (
  <div role="table" aria-labelledby={captionId} className="bleed-x md:mx-0 print:[container-type:inline-size]">
    <div role="row" className={`grid h-[38px] items-center gap-3.5 border-y border-line text-[12px] font-medium text-ink-3 print:break-after-avoid print:break-inside-avoid ${COLUMNS}`}>
      <span role="columnheader">Sector</span>
      <span role="columnheader" className="text-right">Postings</span>
      <span role="columnheader" className="hidden text-right md:block print:block">Share</span>
      <span aria-hidden="true" className="hidden md:block print:block" />
      <span role="columnheader" className="text-right">7 days</span>
    </div>
    {sectors.map((sector) => (
      <div key={sector.slug} role="row" className={`grid h-[42px] items-center gap-3.5 border-b border-line-2 text-[14px] last:border-line print:break-inside-avoid ${COLUMNS}`}>
        <span role="cell" className="truncate font-medium tracking-[-0.005em]">{sector.label}</span>
        <span role="cell" className="text-right font-medium">{formatCount(sector.open)}</span>
        <span role="cell" className="hidden text-right text-ink-2 md:block print:block">{formatShare(sector.open, totalOpen)}</span>
        <span aria-hidden="true" className="hidden md:block print:block">
          <span className="block h-1.5 bg-ink" style={{ width: `${Math.max(1, sector.pct)}%` }} />
        </span>
        <span role="cell" className="text-right">
          <Change delta={sector.delta7d} />
        </span>
      </div>
    ))}
  </div>
);
