import React from 'react';

import { EmptyState } from '../common/EmptyState';
import { Rail } from '../common/Rail';
import { StatusNote } from '../common/StatusNote';
import { CompaniesStrip } from './CompaniesStrip';
import { HeroBand } from './HeroBand';
import { ReleaseTable } from './ReleaseTable';

import { useBoard } from '../../hooks/useBoard';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useFilterUrlSync } from '../../hooks/useFilterUrlSync';
import { useMarket } from '../../hooks/useMarket';

import { formatReleaseTimeLocal, formatReleaseTimeUtc } from '../../lib/format';

/**
 * The Board screen: the hero, the companies strip, and the company table, with loading, error, and day-zero states.
 * @returns The Board screen
 */
export const BoardScreen: React.FC = () => {
  useDocumentTitle(null);
  useFilterUrlSync();
  const { board, loading, error } = useBoard();
  const { market, error: marketError } = useMarket();

  if (!board) {
    return <StatusNote title="Board" loading={loading} error={error} />;
  }

  if (board.updatedAt === null) {
    return (
      <EmptyState
        title="Before the first release"
        body="Rampr has not counted its first morning yet. The figures land here once it does."
        note={`First release at ${formatReleaseTimeUtc()}, ${formatReleaseTimeLocal()} locally.`}
      />
    );
  }

  return (
    <div className="pb-24 print:pb-0">
      <HeroBand market={board.market} index={market?.index ?? null} indexFailed={marketError !== null} />
      <Rail>
        <CompaniesStrip companies={board.companies} companyCount={board.market.companyCount} />
        <ReleaseTable companies={board.companies} />
      </Rail>
    </div>
  );
};
