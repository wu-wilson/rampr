import React, { useEffect, useMemo, useState } from 'react';

import { Caption } from '../common/Caption';
import { GatedPanel } from '../common/GatedPanel';
import { LineChart } from '../common/LineChart';
import { RangeTabs } from '../common/RangeTabs';

import { formatCount, formatDate } from '../../lib/format';
import { prefersReducedMotion } from '../../lib/motion';

import { DURATION, TRANSITION } from '../../constants/animations';

import type { SeriesPoint } from '../../lib/series';
import type { Trajectory } from '../../types/company';
import type { RangeTab } from '../common/RangeTabs';

/** Plot height (px) and the least vertical padding, in postings, around the line. */
const HEIGHT = 280;
const MIN_PAD = 8;
/** The trailing windows offered, in releases labelled as days, shortest first with "all" after; unrelated to the gating threshold. */
const WINDOWS = [14, 30];

interface TrajectorySectionProps {
  /** The company name, for the accessible summary. */
  name: string;
  trajectory: Trajectory;
  /** The trajectory as a plain series, oldest first. */
  series: SeriesPoint[];
}

/**
 * The company chart with range tabs that crossfade between windows, or the building panel while gated.
 * @param props - The company name, its trajectory, and the series
 * @returns The chart section
 */
export const TrajectorySection: React.FC<TrajectorySectionProps> = ({ name, trajectory, series }) => {
  const [range, setRange] = useState('all');
  const [shownRange, setShownRange] = useState('all');
  const [fading, setFading] = useState(false);

  // Crossfade: fade the plot out, swap the window while it is invisible, fade back in.
  useEffect(() => {
    if (range === shownRange) {
      setFading(false);
      return;
    }
    if (prefersReducedMotion()) {
      setShownRange(range);
      return;
    }
    setFading(true);
    const id = window.setTimeout(() => {
      setShownRange(range);
      setFading(false);
    }, DURATION.normal);
    return () => window.clearTimeout(id);
  }, [range, shownRange]);

  const tabs = useMemo<RangeTab[]>(
    () => [
      ...WINDOWS.filter((days) => days < series.length).map((days) => ({ key: String(days), label: `${days} days` })),
      { key: 'all', label: 'All' },
    ],
    [series.length],
  );
  const points = useMemo(() => (shownRange === 'all' ? series : series.slice(-Number(shownRange))), [series, shownRange]);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <div className="print:break-inside-avoid">
      <Caption title="Open postings, daily">
        {!trajectory.gated && <RangeTabs tabs={tabs} value={range} onChange={setRange} ariaLabel="Chart range" />}
      </Caption>
      {trajectory.gated ? (
        <GatedPanel daysTracked={trajectory.daysTracked} label="The trend" note="Every count is already live." />
      ) : (
        <>
          <div className={`transition-opacity ${fading ? 'opacity-0' : 'opacity-100'}`} style={TRANSITION}>
            <LineChart
              points={points}
              previous={series[series.length - points.length - 1]?.value}
              height={HEIGHT}
              minPad={MIN_PAD}
              ariaLabel={
                points.length === 1
                  ? `${name} open postings: ${formatCount(first.value)} on ${formatDate(first.date)}.`
                  : `${name} open postings per release over ${points.length} releases: ${formatCount(first.value)} on ${formatDate(first.date)}, ${formatCount(last.value)} on ${formatDate(last.date)}.`
              }
            />
          </div>
          <p className="mt-2 text-[12.5px] text-ink-3">
            {/* Paper has no range tabs, so a shortened window is named. */}
            {shownRange !== 'all' && <span className="hidden print:inline">The last {formatCount(points.length)} releases. </span>}
            The vertical axis is fitted to the series. The shaded columns are weekends.
          </p>
        </>
      )}
    </div>
  );
};
