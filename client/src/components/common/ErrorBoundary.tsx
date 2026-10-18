import React from 'react';

import { NotFound } from './NotFound';

interface ErrorBoundaryState {
  /** The `resetKey` the state belongs to. */
  key: string;
  failed: boolean;
}

interface ErrorBoundaryProps {
  /** The screen to guard. */
  children: React.ReactNode;
  /** Clears a caught failure when it changes (the location key, new on every navigation), so following any link recovers. */
  resetKey: string;
}

/**
 * Show a designed fallback under the masthead when a screen throws while rendering (a class, as React has no hook for it).
 * @param props - The screen to guard and the key that clears a failure
 * @returns The screen, or the fallback once it has thrown
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { key: this.props.resetKey, failed: false };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return props.resetKey === state.key ? null : { key: props.resetKey, failed: false };
  }

  render(): React.ReactNode {
    if (!this.state.failed) return this.props.children;
    return <NotFound title="Something went wrong" body="This page could not be shown. Reload to try again." reload />;
  }
}
