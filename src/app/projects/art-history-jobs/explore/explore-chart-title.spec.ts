import { JobProperty } from '../art-history-data.model';
import {
  getExploreChartTitle,
  getPercentBaseOptions,
} from './explore-chart-title';
import {
  ExploreSelections,
  PercentBase,
  ValueType,
} from './explore-selections/explore-selections.model';

describe('getExploreChartTitle', () => {
  let selections: ExploreSelections;
  beforeEach(() => {
    selections = {
      valueType: ValueType.percent,
      percentBase: PercentBase.filters,
      years: { start: 2011, end: 2026 },
      fieldValues: ['All'],
      tenureValues: ['All'],
      rankValues: ['All'],
    } as ExploreSelections;
  });

  describe('comparing fields', () => {
    const title = () => getExploreChartTitle(JobProperty.field, selections);
    beforeEach(() => {
      selections.fieldValues = ['Ancient Art', 'Architecture'];
    });
    it('names all jobs if there are no filters', () => {
      expect(title()).toBe("Each field's share of all jobs, 2011–2026");
    });
    it('names the tenure filter', () => {
      selections.tenureValues = ['Tenure track'];
      expect(title()).toBe(
        "Each field's share of all tenure-track jobs, 2011–2026"
      );
    });
    it('names the tenure and rank filters', () => {
      selections.tenureValues = ['Non-tenure track'];
      selections.rankValues = ['Assistant professor'];
      expect(title()).toBe(
        "Each field's share of all non-tenure-track assistant professor jobs, 2011–2026"
      );
    });
    it('names unknown tenure and rank', () => {
      selections.tenureValues = ['Unknown'];
      selections.rankValues = ['Unknown'];
      expect(title()).toBe(
        "Each field's share of all jobs with unknown tenure status and rank, 2011–2026"
      );
    });
    it('describes counts', () => {
      selections.valueType = ValueType.count;
      selections.tenureValues = ['Tenure track'];
      expect(title()).toBe('Count of tenure-track jobs by field, 2011–2026');
    });
    it('works if no fields are selected', () => {
      selections.fieldValues = [];
      expect(title()).toBe("Each field's share of all jobs, 2011–2026");
    });
  });

  it('names the field and rank filters when comparing tenure statuses', () => {
    selections.tenureValues = ['Tenure track', 'Unknown'];
    selections.fieldValues = ['Ancient Art'];
    selections.rankValues = ['Open rank'];
    expect(getExploreChartTitle(JobProperty.tenure, selections)).toBe(
      "Each tenure status's share of all open rank jobs in Ancient Art, 2011–2026"
    );
  });

  it('names the field and tenure filters when comparing ranks', () => {
    selections.rankValues = ['Chair', 'Lecturer'];
    selections.fieldValues = ['Ancient Art'];
    selections.tenureValues = ['Unknown'];
    expect(getExploreChartTitle(JobProperty.rank, selections)).toBe(
      "Each rank's share of all jobs in Ancient Art with unknown tenure status, 2011–2026"
    );
  });

  describe("shares of each category's jobs", () => {
    beforeEach(() => {
      selections.percentBase = PercentBase.category;
    });
    const title = (compareBy: 'field' | 'tenure' | 'rank') =>
      getExploreChartTitle(compareBy, selections);
    it('names the filters first', () => {
      selections.tenureValues = ['Tenure track'];
      expect(title('field')).toBe(
        "Tenure-track share of each field's jobs, 2011–2026"
      );
      selections.rankValues = ['Assistant professor'];
      expect(title('field')).toBe(
        "Tenure-track assistant professor share of each field's jobs, 2011–2026"
      );
    });
    it('names the field filter', () => {
      selections.fieldValues = ['Ancient Art'];
      selections.tenureValues = ['Unknown'];
      expect(title('rank')).toBe(
        "Unknown-tenure Ancient Art share of each rank's jobs, 2011–2026"
      );
    });
    it('does not apply with no filters or to counts', () => {
      expect(title('field')).toBe("Each field's share of all jobs, 2011–2026");
      selections.tenureValues = ['Tenure track'];
      selections.valueType = ValueType.count;
      expect(title('field')).toBe(
        'Count of tenure-track jobs by field, 2011–2026'
      );
    });
  });

  it('labels what percents can be shares of', () => {
    selections.tenureValues = ['Tenure track'];
    expect(
      getPercentBaseOptions(JobProperty.field, selections).map((x) => x.label)
    ).toEqual(['All tenure-track jobs', "Each field's jobs"]);
  });
});
