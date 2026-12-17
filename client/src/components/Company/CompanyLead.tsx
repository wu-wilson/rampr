import React from 'react';

import { Change } from '../common/Change';
import { Emphasis } from '../common/Emphasis';

import { formatCount } from '../../lib/format';
import { changeVerb, predatesWindow, unreadInWindow } from '../../lib/series';

import { GATING_DAYS, SERIES_DAYS } from '../../constants/config';

import type { SeriesExtremes } from '../../lib/series';
import type { CompanyResponse } from '../../types/company';

/**
 * The company's lead sentences: the seven-day move, whether it landed at a series high or low, then how many postings are remote.
 * @param props - The company payload and the series extremes
 * @returns The sentences
 */
const LeadSentence: React.FC<CompanyLeadProps> = ({ data, extremes }) => {
  const { open, delta7d, breakdowns } = data;
  const remote = breakdowns.workMix.remote.count;
  // With nothing open there is nothing to split, so the remote clause drops out; a lone posting reads as "it".
  const remoteClause =
    open === 0 ? null : open === 1 ? (
      <>It is {remote === 1 ? '' : 'not '}listed as remote.</>
    ) : remote === 0 ? (
      <>None are listed as remote.</>
    ) : (
      <>
        Of those, <Emphasis>{formatCount(remote)}</Emphasis> {remote === 1 ? 'is' : 'are'} listed as remote.
      </>
    );

  if (delta7d === null) {
    return (
      <>
        <Emphasis>{formatCount(open)}</Emphasis> {open === 1 ? 'open posting' : 'open postings'} this release. {remoteClause}{' '}
        Changes appear once the series has {GATING_DAYS} releases.
      </>
    );
  }

  // No release inside the window has read the board, so the count is its last read's and no move is claimed.
  if (unreadInWindow(data.trajectory)) {
    return (
      <>
        <Emphasis>{formatCount(open)}</Emphasis> {open === 1 ? 'open posting' : 'open postings'} when its board was last read. {remoteClause}
      </>
    );
  }

  const span = predatesWindow(data.trajectory) ? `a ${SERIES_DAYS}-day` : 'the series';
  // A flat series sits at its own high and low at once, which says nothing, so it claims neither.
  const moved = extremes !== null && extremes.high.value > extremes.low.value;
  const extreme = moved && open >= extremes.high.value ? 'high' : moved && open <= extremes.low.value ? 'low' : null;
  // Kept on one line so "90-day" never breaks at its hyphen.
  const standing = extreme && (
    <>
      , <span className="whitespace-nowrap">{span} {extreme}</span>
    </>
  );
  const move =
    delta7d === 0 ? (
      <>
        Open postings held at <Emphasis>{formatCount(open)}</Emphasis> over the last seven days{standing}.
      </>
    ) : (
      <>
        Open postings {changeVerb(delta7d)} by <Emphasis>{formatCount(Math.abs(delta7d))}</Emphasis> over the last seven days to{' '}
        <Emphasis>{formatCount(open)}</Emphasis>
        {standing}.
      </>
    );
  return (
    <>
      {move} {remoteClause}
    </>
  );
};

interface CompanyLeadProps {
  data: CompanyResponse;
  /** The series high and low, or null with no point to read them from (gated, or no release inside the window). */
  extremes: SeriesExtremes | null;
}

/**
 * The company lead: the name and sentence beside the open-postings figure and its seven-day change.
 * @param props - The company payload and the series extremes
 * @returns The lead
 */
export const CompanyLead: React.FC<CompanyLeadProps> = ({ data, extremes }) => (
  <div className="grid items-end gap-5 pb-[26px] pt-2.5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10">
    <div>
      <h1 className="font-light leading-none tracking-[-0.035em]" style={{ fontSize: 'clamp(44px, 6vw, 64px)' }}>
        {data.company.name}
      </h1>
      <p className="mt-4 max-w-[30em] text-[19px] font-light leading-[1.45] text-ink-2 [text-wrap:pretty]">
        <LeadSentence data={data} extremes={extremes} />
      </p>
    </div>
    <div className="md:text-right">
      <div className="text-[12.5px] font-medium text-ink-3">Open postings</div>
      <div className="-mr-[0.03em] font-light leading-[0.92] tracking-[-0.045em]" style={{ fontSize: 'clamp(64px, 8vw, 104px)' }}>
        {formatCount(data.open)}
      </div>
      <div className="mt-2 text-[15px]">
        {data.delta7d === null ? (
          <span className="text-ink-3">changes at {GATING_DAYS} releases</span>
        ) : unreadInWindow(data.trajectory) ? (
          <span className="text-ink-3">not read in {SERIES_DAYS} days</span>
        ) : (
          <>
            <Change delta={data.delta7d} /> <span className="text-ink-3">over 7 days</span>
          </>
        )}
      </div>
    </div>
  </div>
);
