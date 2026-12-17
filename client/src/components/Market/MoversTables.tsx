import React from 'react';
import { Link } from 'react-router-dom';

import { Change } from '../common/Change';
import { GatedPanel } from '../common/GatedPanel';

import { formatSpokenChange } from '../../lib/format';

import { TRANSITION } from '../../constants/animations';
import { GATING_DAYS } from '../../constants/config';

import type { Mover, Movers } from '../../types/market';

/** A movers table's columns: company (with its sector), 7-day change. */
const COLUMNS = 'grid-cols-[minmax(0,1fr)_auto] gutter-x md:px-4';

interface MoverTableProps {
  title: string;
  movers: Mover[];
  /** Shown in place of rows when no board moved this way. */
  emptyNote: string;
}

/**
 * One side of the movers tables: a header and a row per mover, each linking to the company.
 * @param props - The side's title, its movers, and the note for no movers
 * @returns The table
 */
const MoverTable: React.FC<MoverTableProps> = ({ title, movers, emptyNote }) => (
  <div className="bleed-x md:mx-0">
    <div className={`grid h-[38px] items-center gap-3.5 border-y border-line text-[12px] font-medium text-ink-3 print:break-after-avoid print:break-inside-avoid ${COLUMNS}`}>
      <span>{title}</span>
      <span className="text-right">7 days</span>
    </div>
    {movers.map((mover) => (
      <Link
        key={mover.slug}
        to={`/company/${mover.slug}`}
        aria-label={`${mover.name}, ${mover.sectorLabel}, ${formatSpokenChange(mover.delta, '7 days')}`}
        className={`grid h-[42px] items-center gap-3.5 border-b border-line-2 text-[14px] transition-colors last:border-line hover:bg-hover focus-visible:outline-offset-[-2px] print:break-inside-avoid ${COLUMNS}`}
        style={TRANSITION}
      >
        <span className="truncate font-medium tracking-[-0.005em]">
          {mover.name}{' '}
          <span className="ml-[5px] text-[12.5px] font-normal text-ink-3">{mover.sectorLabel}</span>
        </span>
        <Change delta={mover.delta} className="text-right" />
      </Link>
    ))}
    {movers.length === 0 && <p className="border-b border-line gutter-x py-3 text-[14px] text-ink-3 md:px-4">{emptyNote}</p>}
  </div>
);

interface MoversTablesProps {
  movers: Movers;
  /** Distinct release dates so far, for the gated panel. */
  daysTracked: number;
}

/**
 * The largest seven-day rises and falls side by side, or one building panel while gated.
 * @param props - The movers and the release count for the gated panel
 * @returns The two tables, or the gated panel
 */
export const MoversTables: React.FC<MoversTablesProps> = ({ movers, daysTracked }) => {
  if (movers.gated) {
    return <GatedPanel daysTracked={daysTracked} label="The changes table" note={`Each company also needs ${GATING_DAYS} releases of its own to appear.`} />;
  }
  // Below md each table bleeds by the phone gutter into the gap, so side by side the gap widens by both bleeds to keep 32px between them.
  return (
    <div className="grid gap-8 sm:grid-cols-2 sm:gap-x-[calc(32px_+_var(--gutter-left)_+_var(--gutter-right))] md:gap-x-8">
      <MoverTable title="Rises" movers={movers.heating} emptyNote="No board rose this week." />
      <MoverTable title="Falls" movers={movers.cooling} emptyNote="No board fell this week." />
    </div>
  );
};
