import { JobProperty } from '../art-history-data.model';
import { EntityCategory } from './explore-data.model';
import {
  ExploreSelections,
  PercentBase,
  ValueType,
} from './explore-selections/explore-selections.model';

const variables: EntityCategory[] = [
  JobProperty.field,
  JobProperty.tenure,
  JobProperty.rank,
];

/**
 * Whether there's a choice of what percents are shares of. With every filter at
 * "All", a category's share of its own jobs is always 100%.
 */
export function canChoosePercentBase(
  compareBy: EntityCategory,
  selections: ExploreSelections
): boolean {
  return (
    selections.valueType === ValueType.percent &&
    variables.some(
      (variable) =>
        variable !== compareBy && selections[`${variable}Values`][0] !== 'All'
    )
  );
}

/** Whether percents are shares of each category's own jobs */
export function isShareOfCategory(
  compareBy: EntityCategory,
  selections: ExploreSelections
): boolean {
  return (
    selections.percentBase === PercentBase.category &&
    canChoosePercentBase(compareBy, selections)
  );
}
