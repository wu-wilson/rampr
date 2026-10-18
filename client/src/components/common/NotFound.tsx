import React from 'react';
import { Link } from 'react-router-dom';

import { EmptyState } from './EmptyState';

import { useDocumentTitle } from '../../hooks/useDocumentTitle';

interface NotFoundProps {
  /** Headline; defaults to a generic page-not-found message. */
  title?: string;
  /** Supporting sentence beneath the headline. */
  body?: string;
  /** Whether the link back to the board reloads the page, a clean start after a render error. */
  reload?: boolean;
}

/**
 * The not-found screen for unknown routes and company slugs, with a link back to the board; the error boundary reuses it with its own copy.
 * @param props - Optional headline and body overrides, and whether the link reloads the page
 * @returns The not-found screen
 */
export const NotFound: React.FC<NotFoundProps> = ({
  title = 'Not found',
  body = 'That page is not part of the release. It may have moved, or never existed.',
  reload = false,
}) => {
  useDocumentTitle(title);

  return (
    <EmptyState title={title} body={body}>
      <Link to="/" reloadDocument={reload} className="link mt-px inline-flex h-[34px] items-center text-[13px] font-medium">
        Back to the board
      </Link>
    </EmptyState>
  );
};
