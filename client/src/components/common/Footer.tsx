import React from 'react';

import { Rail } from './Rail';

import { GITHUB_URL } from '../../constants/config';

/**
 * The page footer: where the counts come from and the source link, on one hairline.
 * @returns The footer
 */
export const Footer: React.FC = () => (
  <Rail>
    <footer className="bleed-x flex flex-col items-start gap-2 border-t border-line gutter-x py-6 text-[13px] text-ink-3 sm:flex-row sm:items-center sm:justify-between md:mx-0 md:px-0 print:break-inside-avoid">
      <span>Rampr reads the public feeds of Greenhouse, Lever, and Ashby boards.</span>
      <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="link -my-[7px] inline-flex h-[34px] shrink-0 items-center whitespace-nowrap font-medium">
        Source on GitHub
      </a>
    </footer>
  </Rail>
);
