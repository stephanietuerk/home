import { JobProperty } from '../art-history-data.model';
import { EntityCategory } from './explore-data.model';
import {
  ExploreSelections,
  ValueType,
} from './explore-selections/explore-selections.model';

const all = 'All';
const unknown = 'Unknown';

const categoryLabels: Record<EntityCategory, string> = {
  field: 'field',
  tenure: 'tenure status',
  rank: 'rank',
};

const tenureAdjectives: Record<string, string> = {
  'Tenure track': 'tenure-track',
  'Non-tenure track': 'non-tenure-track',
};

/**
 * The title above the Explore charts. A percent is always a share of the jobs
 * left by the filters (the variables not being compared), so the title names
 * them: "Each field's share of all tenure-track jobs, 2011–2026".
 */
export function getExploreChartTitle(
  compareBy: EntityCategory,
  selections: ExploreSelections
): string {
  const category = categoryLabels[compareBy];
  const jobs = getFilteredJobsLabel(compareBy, selections);
  const years = `${selections.years.start}–${selections.years.end}`;
  return selections.valueType === ValueType.percent
    ? `Each ${category}'s share of all ${jobs}, ${years}`
    : `Count of ${jobs} by ${category}, ${years}`;
}

function getFilteredJobsLabel(
  compareBy: EntityCategory,
  selections: ExploreSelections
): string {
  const getFilter = (variable: EntityCategory): string | null => {
    const value = selections[`${variable}Values`][0];
    return variable === compareBy || value === all ? null : value;
  };
  const field = getFilter(JobProperty.field);
  const tenure = getFilter(JobProperty.tenure);
  const rank = getFilter(JobProperty.rank);
  const unknowns = [
    tenure === unknown ? 'tenure status' : null,
    rank === unknown ? 'rank' : null,
  ].filter((x) => !!x);
  return [
    tenure && tenure !== unknown ? tenureAdjectives[tenure] : null,
    rank && rank !== unknown ? rank.toLowerCase() : null,
    'jobs',
    field ? `in ${field}` : null,
    unknowns.length ? `with unknown ${unknowns.join(' and ')}` : null,
  ]
    .filter((x) => !!x)
    .join(' ');
}
