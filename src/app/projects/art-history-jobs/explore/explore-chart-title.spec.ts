import { JobProperty } from '../art-history-data.model';
import { getExploreChartTitle } from './explore-chart-title';
import {
  ExploreSelections,
  ValueType,
} from './explore-selections/explore-selections.model';

describe('getExploreChartTitle', () => {
  let selections: ExploreSelections;
  beforeEach(() => {
    selections = {
      valueType: ValueType.percent,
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
});
