import React from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import { AboutScreen } from './components/About/AboutScreen';
import { BoardScreen } from './components/Board/BoardScreen';
import { CompanyScreen } from './components/Company/CompanyScreen';
import { MarketScreen } from './components/Market/MarketScreen';
import { AppNav } from './components/common/AppNav';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Footer } from './components/common/Footer';
import { NotFound } from './components/common/NotFound';

import { useRouteChange } from './hooks/useRouteChange';

/**
 * The app shell: the masthead, the four routed screens and a catch-all not-found inside the error boundary, the footer, and the route-change announcer.
 * @returns The app shell
 */
export const App: React.FC = () => {
  const location = useLocation();
  const { mainRef, regionRef } = useRouteChange();

  return (
    <div className="flex min-h-dvh flex-col bg-paper pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <AppNav />
      <main ref={mainRef} className="flex flex-1 flex-col focus-visible:outline-0">
        <ErrorBoundary resetKey={location.key}>
          <Routes>
            <Route path="/" element={<BoardScreen />} />
            <Route path="/company/:slug" element={<CompanyScreen />} />
            <Route path="/market" element={<MarketScreen />} />
            <Route path="/about" element={<AboutScreen />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
      <p ref={regionRef} aria-live="polite" className="sr-only" />
    </div>
  );
};
