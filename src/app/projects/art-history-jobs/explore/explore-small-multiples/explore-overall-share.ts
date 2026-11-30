import { JobDatum } from '../../art-history-data.model';
import {
  ExploreOverallShare,
  ExploreSeries,
  ExploreSeriesDatum,
} from './explore-small-multiples.model';

/** Categories with fewer jobs than this are set apart */
export const smallTotal = 10;

/**
 * The share over all the years together. Averaging the years' shares would
 * give a year with one job as much weight as a year with twenty.
 */
export function getOverallShare(data: JobDatum[]): ExploreOverallShare {
  const sum = (getValue: (d: JobDatum) => number) =>
    data.reduce((acc, d) => acc + getValue(d), 0);
  const total = sum((d) => d.total);
  return {
    share: total ? sum((d) => d.count) / total : null,
    total,
    isSmall: total < smallTotal,
  };
}

/** Highest share first, with categories that have few jobs at the end */
export function compareOverallShares(
  a: ExploreSeries,
  b: ExploreSeries
): number {
  return (
    Number(a.overall.isSmall) - Number(b.overall.isSmall) ||
    (b.overall.share ?? -1) - (a.overall.share ?? -1)
  );
}

/** Drops data without a value and numbers the runs of years that are left */
export function getRuns(
  data: JobDatum[],
  hasValue: (d: JobDatum) => boolean
): ExploreSeriesDatum[] {
  let run = 0;
  return data.reduce((acc, d, i) => {
    if (!hasValue(d)) return acc;
    if (i > 0 && !hasValue(data[i - 1])) run += 1;
    const isLone =
      data.length > 1 &&
      [data[i - 1], data[i + 1]].every((x) => !x || !hasValue(x));
    return [...acc, { ...d, run, isLone }];
  }, [] as ExploreSeriesDatum[]);
}
