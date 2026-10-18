import React, { useId } from 'react';

import { Caption } from '../common/Caption';
import { Change } from '../common/Change';
import { GatedPanel } from '../common/GatedPanel';

import { formatCount, formatDayDate } from '../../lib/format';

import { DAILY_TABLE_ROWS } from '../../constants/config';

import type { SeriesPoint } from '../../lib/series';
import type { Trajectory } from '../../types/company';

/** The daily table's columns: release, postings, change. */
const COLUMNS = 'grid-cols-[minmax(0,1fr)_76px_76px] gutter-x md:px-4';

interface DailyTableProps {
  trajectory: Trajectory;
  /** The trajectory as a plain series, oldest first. */
  series: SeriesPoint[];
}

/**
 * The last `DAILY_TABLE_ROWS` releases (fewer in a short window), latest first, with each count and its change, or the building panel.
 * @param props - The trajectory and the series
 * @returns The table section
 */
export const DailyTable: React.FC<DailyTableProps> = ({ trajectory, series }) => {
  const captionId = useId();
  // A window no longer than the table starts at its first release, which has nothing earlier inside it to compare with.
  const start = Math.max(0, series.length - DAILY_TABLE_ROWS);
  const rows = series
    .slice(start)
    .map((point, index) => ({ point, change: start + index > 0 ? point.value - series[start + index - 1].value : null }))
    .reverse();

  return (
    <div className="print:break-inside-avoid">
      <Caption id={captionId} title={trajectory.gated ? 'Daily releases' : rows.length === 1 ? 'Latest release' : `Last ${formatCount(rows.length)} releases`} />
      {trajectory.gated ? (
        <GatedPanel daysTracked={trajectory.daysTracked} label="The daily table" note="Every count is already live." />
      ) : (
        <div role="table" aria-labelledby={captionId} className="bleed-x md:mx-0">
          <div role="row" className={`grid h-[38px] items-center gap-3.5 border-y border-line text-[12px] font-medium text-ink-3 print:break-after-avoid print:break-inside-avoid ${COLUMNS}`}>
            <span role="columnheader">Release</span>
            <span role="columnheader" className="text-right">Postings</span>
            <span role="columnheader" className="text-right">Change</span>
          </div>
          {rows.map(({ point, change }, index) => (
            <div
              key={point.date}
              role="row"
              className={`grid h-9 items-center gap-3.5 border-b border-line-2 text-[13.5px] last:border-line print:break-inside-avoid ${index === 0 ? 'font-medium' : ''} ${COLUMNS}`}
            >
              <span role="cell">{formatDayDate(point.date)}</span>
              <span role="cell" className="text-right">{formatCount(point.value)}</span>
              <span role="cell" className="text-right">
                <Change delta={change} />
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
