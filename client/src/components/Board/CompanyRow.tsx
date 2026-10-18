import React from 'react';
import { Link } from 'react-router-dom';

import { Change } from '../common/Change';
import { BOARD_COLUMNS } from './TableHeader';

import { formatCount, formatSpokenChange } from '../../lib/format';

import { TRANSITION } from '../../constants/animations';

import type { BoardCompany } from '../../types/board';

interface CompanyRowProps {
  company: BoardCompany;
  /** Whether the table is sorted by 30 days, when phones show that change in place of the 7-day one. */
  sortedByThirtyDays: boolean;
}

/**
 * One company table row, linking to the company page and keyed by `data-key` so a sort can slide it.
 * @param props - The company to render, and whether the table is sorted by 30 days
 * @returns The row link
 */
export const CompanyRow: React.FC<CompanyRowProps> = ({ company, sortedByThirtyDays }) => (
  <Link
    to={`/company/${company.slug}`}
    data-key={company.slug}
    aria-label={
      company.counted
        ? `${company.name}, rank ${company.rank}, ${company.sectorLabel}, ${formatCount(company.open)} ${company.open === 1 ? 'posting' : 'postings'}, ${formatSpokenChange(company.delta7d, '7 days')}, ${formatSpokenChange(company.delta30d, '30 days')}`
        : `${company.name}, ${company.sectorLabel}, not counted yet`
    }
    className={`grid h-[46px] items-center gap-3.5 border-b border-line-2 bg-paper text-[14px] transition-colors last-of-type:border-line hover:bg-hover focus-visible:outline-offset-[-2px] print:break-inside-avoid ${BOARD_COLUMNS}`}
    style={TRANSITION}
  >
    <span className="text-right text-[13px] text-ink-3">{company.counted && company.rank}</span>
    <span className="truncate font-medium tracking-[-0.005em]">{company.name}</span>
    <span className="hidden truncate text-[13px] text-ink-2 md:block print:block">{company.sectorLabel}</span>
    {/* A board no release has read yet has no count to show, so it reads "new" like a change with nothing to compare. */}
    {company.counted ? (
      <span className="text-right font-medium">{formatCount(company.open)}</span>
    ) : (
      <span className="text-right text-[12.5px] text-ink-3" title="Not counted yet">
        new
      </span>
    )}
    <Change delta={company.delta7d} className={`text-right ${sortedByThirtyDays ? 'hidden md:block print:block' : ''}`} />
    <Change delta={company.delta30d} className={`text-right ${sortedByThirtyDays ? '' : 'hidden md:block print:block'}`} />
  </Link>
);
