import { parseIsoDate } from './format';

import type { Trajectory } from '../types/company';

/** One dated value on a daily series. */
export interface SeriesPoint {
  /** ISO snapshot date (`YYYY-MM-DD`). */
  date: string;
  value: number;
}

/** The highest and lowest points of a series, each with the day it was recorded. */
export interface SeriesExtremes {
  high: SeriesPoint;
  low: SeriesPoint;
}

/**
 * Whether an ISO date falls on a Saturday or Sunday, for the chart weekend bands.
 * @param iso - An ISO date string
 * @returns True on weekends
 */
export function isWeekend(iso: string): boolean {
  const day = parseIsoDate(iso).getUTCDay();
  return day === 0 || day === 6;
}

/**
 * Find a series' high and low, ties going to the most recent day.
 * @param points - The series, oldest first; must not be empty
 * @returns The high and low points
 */
export function seriesExtremes(points: SeriesPoint[]): SeriesExtremes {
  let high = points[0];
  let low = points[0];
  for (const point of points) {
    if (point.value >= high.value) high = point;
    if (point.value <= low.value) low = point;
  }
  return { high, low };
}

/**
 * Whether a company has releases from before the trend window, so its high and low are window figures rather than its whole series'.
 * @param trajectory - The company's trajectory: its release count and the window's points
 * @returns True when its record runs back past the window
 */
export function predatesWindow(trajectory: Trajectory): boolean {
  // A gated trajectory carries no points, so its release count says nothing about the window.
  return !trajectory.gated && trajectory.daysTracked > trajectory.points.length;
}

/**
 * Whether a company is past the gate but no release inside the trend window has read its board, so its count is its last read's.
 * @param trajectory - The company's trajectory
 * @returns True when the window holds no point for a company past the gate
 */
export function unreadInWindow(trajectory: Trajectory): boolean {
  return !trajectory.gated && trajectory.points.length === 0;
}

/**
 * The verb for a non-zero signed change, past tense, for the lead sentences.
 * @param delta - The signed change, never zero
 * @returns `rose` or `fell`
 */
export function changeVerb(delta: number): string {
  return delta > 0 ? 'rose' : 'fell';
}
