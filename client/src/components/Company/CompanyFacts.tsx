import React from 'react';

import { formatCount, formatOrdinal, formatShare, formatShortDate } from '../../lib/format';
import { predatesWindow } from '../../lib/series';

import { GATING_DAYS, SERIES_DAYS } from '../../constants/config';

import type { SeriesExtremes } from '../../lib/series';
import type { CompanyResponse } from '../../types/company';

interface FactProps {
  label: string;
  value: React.ReactNode;
  /** A small qualifier after the value. */
  small?: string;
}

/**
 * One cell of the facts row: a label over a value with an optional small qualifier, the value at the cell's foot so a row's figures align.
 * @param props - The label, the value, and its qualifier
 * @returns The cell
 */
const Fact: React.FC<FactProps> = ({ label, value, small }) => (
  <div className="flex flex-col py-3.5 pl-5 pr-4 last:col-span-full md:last:col-span-1 md:pl-0 print:last:col-span-1">
    <dt className="text-[12.5px] font-medium text-ink-3">{label}</dt>
    <dd className="mt-auto whitespace-nowrap pt-[3px] text-[17px] font-medium tracking-[-0.015em]">
      {value}
      {small && <>{' '}<small className="ml-[3px] text-[12.5px] font-normal tracking-normal text-ink-3">{small}</small></>}
    </dd>
  </div>
);

interface CompanyFactsProps {
  data: CompanyResponse;
  /** The series high and low, or null with no point to read them from (gated, or no release inside the window). */
  extremes: SeriesExtremes | null;
}

/**
 * The facts row under the company lead: overall and sector rank, sector share, and the series high and low.
 * @param props - The company payload and the series extremes
 * @returns The facts row
 */
export const CompanyFacts: React.FC<CompanyFactsProps> = ({ data, extremes }) => {
  const { company } = data;
  const { points } = data.trajectory;
  const latest = points[points.length - 1];
  const span = predatesWindow(data.trajectory) ? `${SERIES_DAYS}-day` : 'Series';
  const when = (date: string): string => (date === latest.date ? 'latest' : formatShortDate(date));
  const placeholder = (
    <span className="inline-block whitespace-normal text-[13px] font-normal leading-snug text-ink-3">
      {data.trajectory.gated ? `at ${GATING_DAYS} releases` : `none in ${SERIES_DAYS} days`}
    </span>
  );

  return (
    <dl className="bleed-x grid grid-cols-2 border-y border-line pl-[calc(var(--gutter-left)_-_20px)] pr-[calc(var(--gutter-right)_-_20px)] md:mx-0 md:grid-cols-5 md:px-0 print:grid-cols-5">
      <Fact label="Rank, all boards" value={formatOrdinal(company.rank)} small={`of ${formatCount(company.companyCount)}`} />
      <Fact label={`Rank in ${company.sectorLabel}`} value={formatOrdinal(company.sectorRank)} small={`of ${formatCount(company.sectorCompanyCount)}`} />
      <Fact label={`Share of ${company.sectorLabel}`} value={formatShare(data.open, company.sectorOpen)} />
      <Fact label={`${span} high`} value={extremes ? formatCount(extremes.high.value) : placeholder} small={extremes ? when(extremes.high.date) : undefined} />
      <Fact label={`${span} low`} value={extremes ? formatCount(extremes.low.value) : placeholder} small={extremes ? when(extremes.low.date) : undefined} />
    </dl>
  );
};
