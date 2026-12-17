import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Caption } from '../common/Caption';
import { Reveal } from '../common/Reveal';
import { CompanyRow } from './CompanyRow';
import { TableControls } from './TableControls';
import { TableHeader } from './TableHeader';

import { useFlipReorder } from '../../hooks/useFlipReorder';
import { useFilterStore } from '../../store/filterStore';

import { formatCount } from '../../lib/format';
import { naturalAscending } from '../../lib/sort';

import { TABLE_PREVIEW_ROWS } from '../../constants/config';

import type { BoardCompany, BoardSort } from '../../types/board';
import type { SectorOption } from './TableControls';

/**
 * Order the company table's rows for the active sort.
 * @param rows - The rows to order
 * @param sort - The active sort
 * @returns A sorted copy of the rows
 */
function orderRows(rows: BoardCompany[], sort: BoardSort): BoardCompany[] {
  const direction = sort.ascending === naturalAscending(sort.key) ? 1 : -1;
  const byChange =
    (pick: (row: BoardCompany) => number | null) =>
    (a: BoardCompany, b: BoardCompany): number => {
      const x = pick(a);
      const y = pick(b);
      if (x === null || y === null) return Number(x === null) - Number(y === null);
      return (y - x) * direction || b.open - a.open;
    };
  const compare: Record<BoardSort['key'], (a: BoardCompany, b: BoardCompany) => number> = {
    name: (a, b) => a.name.localeCompare(b.name) * direction,
    // Boards not yet read stay after every counted one, whichever way the counts run.
    open: (a, b) => Number(!a.counted) - Number(!b.counted) || (b.open - a.open) * direction || a.name.localeCompare(b.name),
    d7: byChange((row) => row.delta7d),
    d30: byChange((row) => row.delta30d),
  };
  return [...rows].sort(compare[sort.key]);
}

/**
 * The print line naming what a printed table holds, since paper has no controls.
 * @param shown - Rows the table shows
 * @param matching - Rows that match the sector and search
 * @param sectorLabel - The chosen sector's label, or undefined for all sectors
 * @param query - The trimmed search, or empty
 * @returns The line, or null when the table holds the whole board
 */
function printedScope(shown: number, matching: number, sectorLabel: string | undefined, query: string): string | null {
  const noun = `${sectorLabel ? `${sectorLabel} ` : ''}${matching === 1 ? 'company' : 'companies'}${query ? ` matching “${query}”` : ''}`;
  if (shown < matching) return `The first ${formatCount(shown)} of ${formatCount(matching)} ${noun}.`;
  return sectorLabel || query ? `${formatCount(matching)} ${noun}.` : null;
}

interface ReleaseTableProps {
  /** Every company on the board. */
  companies: BoardCompany[];
}

/**
 * The company table, sorted and filtered locally and showing `TABLE_PREVIEW_ROWS` rows until expanded.
 * @param props - Every company on the board
 * @returns The table section
 */
export const ReleaseTable: React.FC<ReleaseTableProps> = ({ companies }) => {
  const sector = useFilterStore((s) => s.sector);
  const setSector = useFilterStore((s) => s.setSector);
  const sort = useFilterStore((s) => s.sort);
  const sortedByThirtyDays = sort.key === 'd30';
  const search = useFilterStore((s) => s.search);
  const [expanded, setExpanded] = useState(false);
  const rowsRef = useRef<HTMLDivElement>(null);
  useFlipReorder(rowsRef);

  const sectors = useMemo<SectorOption[]>(() => {
    const seen = new Map<string, string>();
    companies.forEach((company) => seen.set(company.sector, company.sectorLabel));
    return [...seen].map(([slug, label]) => ({ slug, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [companies]);

  // A sector the board doesn't list (a stale or mistyped link) is ignored, then cleared from the store and the URL.
  const sectorListed = sectors.some((option) => option.slug === sector);
  useEffect(() => {
    if (sector !== null && !sectorListed) setSector(null);
  }, [sector, sectorListed, setSector]);

  const matching = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = companies.filter(
      (company) => (!sectorListed || company.sector === sector) && (!query || company.name.toLowerCase().includes(query)),
    );
    return orderRows(rows, sort);
  }, [companies, sector, sectorListed, search, sort]);

  const shown = expanded ? matching : matching.slice(0, TABLE_PREVIEW_ROWS);
  const sectorLabel = sectors.find((option) => option.slug === sector)?.label;
  const scope = printedScope(shown.length, matching.length, sectorLabel, search.trim());

  return (
    <Reveal className="pt-14 print:break-before-page print:pt-0">
      <Caption title="Open postings by company">
        <TableControls sectors={sectors} />
      </Caption>
      {/* On paper the table measures its own width for the narrow columns, since some browsers size print media queries to the window. */}
      <div className="bleed-x md:mx-0 print:[container-type:inline-size]">
        {/* On paper the header and rows form a table, so the header repeats at the top of every page the rows run onto. */}
        <div className="print:table print:w-full">
          <div className="print:table-header-group print:break-inside-avoid">
            <TableHeader sortedByThirtyDays={sortedByThirtyDays} />
          </div>
          <div ref={rowsRef} className="relative grid print:table-row-group">
            {shown.map((company) => (
              <CompanyRow key={company.slug} company={company} sortedByThirtyDays={sortedByThirtyDays} />
            ))}
            {shown.length === 0 && (
              <p className="border-b border-line gutter-x py-4 text-[14px] text-ink-3 md:px-4">
                No company matches.{' '}
                <span className="print:hidden">{sectorListed ? 'Clear the search or choose another sector.' : 'Try another name.'}</span>
              </p>
            )}
            {scope && <p className="hidden gutter-x pt-3 text-[12.5px] text-ink-3 md:px-0 print:block print:break-before-avoid">{scope}</p>}
          </div>
        </div>
      </div>
      {matching.length > TABLE_PREVIEW_ROWS && (
        <div className="flex justify-center pt-3 print:hidden">
          <button type="button" onClick={() => setExpanded((prev) => !prev)} className="link h-[34px] text-[13px] font-medium">
            {expanded ? `Show the first ${TABLE_PREVIEW_ROWS} companies` : `Show all ${formatCount(matching.length)} companies`}
          </button>
        </div>
      )}
    </Reveal>
  );
};
