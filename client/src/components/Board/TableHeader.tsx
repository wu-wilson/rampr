import React from 'react';

import { useFilterStore } from '../../store/filterStore';

import { TRANSITION } from '../../constants/animations';

import type { BoardSortKey } from '../../types/board';

/** The company table's grid: on phones, at the gutter, rank, company, postings, and one change, all six columns inset 16px from `md`, and all six in print, the number columns narrower on paper under 700px wide. */
export const BOARD_COLUMNS =
  'grid-cols-[28px_minmax(0,1fr)_64px_60px] gutter-x md:grid-cols-[32px_minmax(0,1fr)_120px_100px_100px_100px] md:px-4 print:grid-cols-[32px_minmax(0,1fr)_120px_100px_100px_100px] print:[@container(max-width:699px)]:grid-cols-[28px_minmax(0,1fr)_80px_64px_60px_60px]';

interface SortButtonProps {
  column: BoardSortKey;
  label: string;
  /** Right-align numeric columns. */
  right?: boolean;
  /** Extra classes, e.g. to hide the column on phones. */
  className?: string;
}

/**
 * A sortable column header: the label with a small chevron that appears on the active column and turns when the order flips.
 * @param props - The column, its label, whether it aligns right, and extra classes
 * @returns The header button, with a plain-text copy for paper
 */
const SortButton: React.FC<SortButtonProps> = ({ column, label, right, className }) => {
  const sort = useFilterStore((s) => s.sort);
  const toggleSort = useFilterStore((s) => s.toggleSort);
  const active = sort.key === column;
  const chevron = (
    <svg
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={`h-[10px] w-[10px] transition-[opacity,transform] ${active ? 'opacity-100' : 'opacity-0'} ${
        active && sort.ascending ? 'rotate-180' : ''
      }`}
      style={TRANSITION}
    >
      <path d="M2.5 4 5 6.5 7.5 4" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  const content = (
    <>
      {right && chevron}
      {label}
      {!right && chevron}
    </>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => toggleSort(column)}
        aria-label={active ? `Sort by ${label}, ${sort.ascending ? 'ascending' : 'descending'}` : `Sort by ${label}`}
        aria-pressed={active}
        className={`inline-flex items-center gap-1 self-stretch whitespace-nowrap transition-colors focus-visible:relative focus-visible:z-[1] print:hidden ${active ? 'text-ink hover:text-ink-2' : 'hover:text-ink'} ${
          right ? 'justify-end' : ''
        } ${className ?? ''}`}
        style={TRANSITION}
      >
        {content}
      </button>
      {/* Chrome leaves buttons out of a header it repeats on each printed page, so paper gets the label as plain text. */}
      <span aria-hidden="true" className={`hidden items-center gap-1 whitespace-nowrap print:inline-flex ${right ? 'justify-end' : ''} ${active ? 'text-ink' : ''}`}>
        {content}
      </span>
    </>
  );
};

interface TableHeaderProps {
  /** Whether the table is sorted by 30 days, when phones show that change in place of the 7-day one. */
  sortedByThirtyDays: boolean;
}

/**
 * The company table's header row: rank, sector, and the four sortable columns.
 * @param props - Whether the table is sorted by 30 days
 * @returns The header row
 */
export const TableHeader: React.FC<TableHeaderProps> = ({ sortedByThirtyDays }) => (
  <div
    className={`grid h-[38px] items-center gap-3.5 border-y border-line text-[12px] font-medium text-ink-3 print:break-after-avoid print:break-inside-avoid ${BOARD_COLUMNS}`}
  >
    <span className="text-right">Rank</span>
    <SortButton column="name" label="Company" />
    <span className="hidden md:block print:block">Sector</span>
    <SortButton column="open" label="Postings" right />
    <SortButton column="d7" label="7 days" right className={sortedByThirtyDays ? 'hidden md:inline-flex' : undefined} />
    <SortButton column="d30" label="30 days" right className={sortedByThirtyDays ? undefined : 'hidden md:inline-flex'} />
  </div>
);
