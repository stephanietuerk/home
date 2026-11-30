import { JobDatum } from '../../art-history-data.model';
import {
  compareOverallShares,
  getOverallShare,
  getRuns,
} from './explore-overall-share';
import { ExploreSeries } from './explore-small-multiples.model';

const datum = (count: number, total: number): JobDatum =>
  ({ count, total, percent: total ? count / total : undefined }) as JobDatum;

describe('explore overall share', () => {
  it('weights years by their jobs', () => {
    const data = [datum(1, 1), datum(0, 0), datum(5, 19)];
    expect(getOverallShare(data)).toEqual({
      share: 0.3,
      total: 20,
      isSmall: false,
    });
  });

  it('has no share if there are no jobs', () => {
    expect(getOverallShare([datum(0, 0)])).toEqual({
      share: null,
      total: 0,
      isSmall: true,
    });
  });

  it('sorts by share, with small totals last', () => {
    const series = [
      [datum(1, 1)],
      [datum(5, 20)],
      [datum(0, 0)],
      [datum(15, 20)],
    ].map(
      (data, i) =>
        ({ name: `${i}`, overall: getOverallShare(data) }) as ExploreSeries
    );
    expect(series.sort(compareOverallShares).map((x) => x.name)).toEqual([
      '3',
      '1',
      '0',
      '2',
    ]);
  });

  it('numbers the runs of data between gaps', () => {
    const data = [0, 1, 1, 0, 0, 1, 0, 1].map((total) => datum(0, total));
    expect(
      getRuns(data, (d) => d.percent !== undefined).map((d) => d.run)
    ).toEqual([1, 1, 2, 3]);
    expect(
      getRuns(data, (d) => d.percent !== undefined).map((d) => d.isLone)
    ).toEqual([false, false, true, true]);
  });
});
