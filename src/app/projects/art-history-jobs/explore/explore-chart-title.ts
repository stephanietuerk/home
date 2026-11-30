import { SegmentedControlOption } from '../../../shared/components/segmented-control/segmented-control.component';
import { JobProperty } from '../art-history-data.model';
import { EntityCategory } from './explore-data.model';
import { isShareOfCategory } from './explore-percent-base';
import {
  ExploreSelections,
  PercentBase,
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
  if (isShareOfCategory(compareBy, selections)) {
    return `${getFiltersLabel(compareBy, selections)} share of each ${category}'s jobs, ${years}`;
  }
  return selections.valueType === ValueType.percent
    ? `Each ${category}'s share of all ${jobs}, ${years}`
    : `Count of ${jobs} by ${category}, ${years}`;
}

/** The labels for choosing what percents are shares of */
export function getPercentBaseOptions(
  compareBy: EntityCategory,
  selections: ExploreSelections
): SegmentedControlOption<keyof typeof PercentBase>[] {
  return [
    {
      label: `All ${getFilteredJobsLabel(compareBy, selections)}`,
      value: PercentBase.filters,
    },
    {
      label: `Each ${categoryLabels[compareBy]}'s jobs`,
      value: PercentBase.category,
    },
  ];
}

/** The filters' values, or null for the compared variable and for "All" */
function getFilters(
  compareBy: EntityCategory,
  selections: ExploreSelections
): Record<EntityCategory, string | null> {
  const getFilter = (variable: EntityCategory): string | null => {
    const value = selections[`${variable}Values`][0];
    return variable === compareBy || value === all ? null : value;
  };
  return {
    field: getFilter(JobProperty.field),
    tenure: getFilter(JobProperty.tenure),
    rank: getFilter(JobProperty.rank),
  };
}

/** The filters as an adjective, like "Tenure-track assistant professor" */
function getFiltersLabel(
  compareBy: EntityCategory,
  selections: ExploreSelections
): string {
  const { field, tenure, rank } = getFilters(compareBy, selections);
  const label = [
    tenure === unknown ? 'unknown-tenure' : tenureAdjectives[tenure],
    rank === unknown ? 'unknown-rank' : rank?.toLowerCase(),
    field,
  ]
    .filter((x) => !!x)
    .join(' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function getFilteredJobsLabel(
  compareBy: EntityCategory,
  selections: ExploreSelections
): string {
  const { field, tenure, rank } = getFilters(compareBy, selections);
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
