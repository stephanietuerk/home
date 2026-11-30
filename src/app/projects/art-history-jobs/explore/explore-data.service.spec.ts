import { of } from 'rxjs';
import { JobDatum, JobProperty } from '../art-history-data.model';
import { ArtHistoryDataService } from '../art-history-data.service';
import { ExploreDataService } from './explore-data.service';
import {
  ExploreSelections,
  PercentBase,
  ValueType,
} from './explore-selections/explore-selections.model';

const assistant = 'Assistant professor';
const associate = 'Associate professor';

describe('ExploreDataService', () => {
  let data: JobDatum[];
  let service: ExploreDataService;
  let latest: JobDatum[];

  const row = (
    field: string,
    tenure: string,
    rank: string[],
    count: number
  ): JobDatum => ({
    year: new Date(Date.UTC(2020, 0, 1)),
    field,
    tenure,
    rank,
    count,
  });

  const select = (selections: Partial<ExploreSelections>) =>
    service.updateSelections(selections);

  const values = (property: 'count' | 'percent' | 'total') =>
    latest.map((x) => x[property]);

  beforeEach(() => {
    data = [
      row('All', 'All', ['All'], 10),
      row('All', 'All', [assistant], 5),
      row('All', 'All', [assistant, associate], 3),
      row('All', 'All', [associate], 2),
      row('A', 'All', ['All'], 6),
      row('A', 'All', [assistant], 3),
      row('A', 'All', [assistant, associate], 1),
      row('A', 'All', [associate], 2),
      row('B', 'All', ['All'], 4),
      row('B', 'All', [assistant], 2),
      row('B', 'All', [assistant, associate], 2),
      row('A', 'Tenure track', [assistant], 2),
      row('A', 'Tenure track', [assistant, associate], 1),
      row('A', 'Tenure track', ['All'], 4),
    ];
    service = new ExploreDataService({
      data$: of(data),
      dataYears: [2020, 2020],
    } as unknown as ArtHistoryDataService);
    service.init();
    service.acrossTimeData$.subscribe((x) => (latest = x));
    select({
      fieldValues: ['A', 'B'],
      tenureValues: ['All'],
      rankValues: [assistant],
    });
  });

  it('adds up every row that includes the rank, in the count and the total', () => {
    expect(values('count')).toEqual([4, 4]);
    expect(values('total')).toEqual([8, 8]);
  });

  it("gives fields' percents that add up to 100%", () => {
    expect(values('percent')).toEqual([0.5, 0.5]);
  });

  it('uses the total for the field and rank when comparing tenure statuses', () => {
    service.setCompareBy(JobProperty.tenure);
    select({
      fieldValues: ['A'],
      tenureValues: ['Tenure track'],
      rankValues: [assistant],
    });
    expect(values('count')).toEqual([3]);
    expect(values('total')).toEqual([4]);
  });

  it('uses the total for the field and tenure when comparing ranks', () => {
    service.setCompareBy(JobProperty.rank);
    select({
      fieldValues: ['A'],
      tenureValues: ['All'],
      rankValues: [assistant, associate],
    });
    expect(values('count')).toEqual([4, 3]);
    expect(values('total')).toEqual([6, 6]);
  });

  it('gives the same counts however often a rank is selected', () => {
    [associate, assistant, associate, assistant].forEach((rank) =>
      select({ rankValues: [rank] })
    );
    expect(values('count')).toEqual([4, 4]);
  });

  describe("shares of each category's jobs", () => {
    beforeEach(() => select({ percentBase: PercentBase.category }));

    it("uses each field's jobs as the total", () => {
      select({ tenureValues: ['Tenure track'], rankValues: ['All'] });
      select({ fieldValues: ['A'] });
      expect(values('count')).toEqual([4]);
      expect(values('total')).toEqual([6]);
    });

    it("uses each rank's jobs as the total when comparing ranks", () => {
      service.setCompareBy(JobProperty.rank);
      select({
        fieldValues: ['A'],
        tenureValues: ['All'],
        rankValues: [assistant, associate],
      });
      expect(values('count')).toEqual([4, 3]);
      expect(values('total')).toEqual([8, 5]);
    });

    it('has no percent if a category has no jobs', () => {
      data.forEach((x) => {
        if (x.field === 'A') x.count = 0;
      });
      select({ tenureValues: ['Tenure track'], fieldValues: ['A'] });
      expect(values('percent')).toEqual([undefined]);
    });
  });

  it('gives no percents or totals for counts', () => {
    select({ valueType: ValueType.count });
    expect(values('percent')).toEqual([undefined, undefined]);
  });

  it('does not change the source data', () => {
    const before = JSON.stringify(data);
    select({ rankValues: [associate] });
    select({ rankValues: ['All'] });
    select({ valueType: ValueType.count, rankValues: [assistant] });
    expect(JSON.stringify(data)).toBe(before);
    expect(data.some((x) => 'percent' in x)).toBeFalse();
  });
});
