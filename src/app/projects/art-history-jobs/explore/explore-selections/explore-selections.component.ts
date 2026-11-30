import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable, filter, map } from 'rxjs';
import { ComboboxModule } from '../../../../shared/components/combobox/combobox.module';
import { SvgIconComponent } from '../../../../shared/components/svg-icon/svg-icon.component';
import { JobProperty } from '../../art-history-data.model';
import { EntityCategory } from '../explore-data.model';
import { ExploreDataService } from '../explore-data.service';
import {
  SegmentedControlComponent,
  SegmentedControlOption,
} from '../../../../shared/components/segmented-control/segmented-control.component';
import {
  fieldValueOptions,
  rankValueOptions,
  tenureValueOptions,
} from './explore-selections.constants';
import {
  ExploreSelections,
  FilterType,
  ValueType,
  VariableOption,
} from './explore-selections.model';

interface ChoiceOption {
  /** The string stored in selections (full field name, or tenure/rank label) */
  key: string;
  label: string;
  color?: string;
}

interface FilterViewModel {
  variable: EntityCategory;
  label: string;
  options: ChoiceOption[];
  selected: string;
}

interface ViewModel {
  compareBy: EntityCategory;
  valuesLabel: string;
  valueOptions: ChoiceOption[];
  selectedValues: string[];
  filters: FilterViewModel[];
}

const variables: EntityCategory[] = [
  JobProperty.field,
  JobProperty.tenure,
  JobProperty.rank,
];

const variableLabels: Record<EntityCategory, { one: string; many: string }> = {
  field: { one: 'Field', many: 'Fields' },
  tenure: { one: 'Tenure status', many: 'Tenure statuses' },
  rank: { one: 'Rank', many: 'Ranks' },
};

@Component({
  selector: 'app-explore-selections',
  imports: [
    CommonModule,
    ComboboxModule,
    SegmentedControlComponent,
    SvgIconComponent,
  ],
  templateUrl: './explore-selections.component.html',
  styleUrls: ['./explore-selections.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExploreSelectionsComponent {
  compareOptions: SegmentedControlOption<EntityCategory>[] = variables.map(
    (variable) => ({ label: variableLabels[variable].one, value: variable })
  );
  vm$: Observable<ViewModel>;

  constructor(public dataService: ExploreDataService) {
    this.vm$ = this.dataService.selections$.pipe(
      filter((selections) => !!selections),
      map((selections) => this.getViewModel(selections))
    );
  }

  toggleValue(vm: ViewModel, key: string): void {
    const values = vm.selectedValues.includes(key)
      ? vm.selectedValues.filter((x) => x !== key)
      : [...vm.selectedValues, key];
    // Keep option order regardless of click order
    const ordered = vm.valueOptions
      .map((x) => x.key)
      .filter((x) => values.includes(x));
    this.dataService.updateSelections({ [`${vm.compareBy}Values`]: ordered });
  }

  selectAllValues(vm: ViewModel): void {
    this.dataService.updateSelections({
      [`${vm.compareBy}Values`]: vm.valueOptions
        .map((x) => x.key)
        .filter((x) => x !== 'All'),
    });
  }

  clearValues(vm: ViewModel): void {
    this.dataService.updateSelections({ [`${vm.compareBy}Values`]: [] });
  }

  setFilter(variable: EntityCategory, value: string): void {
    if (!value) return;
    this.dataService.updateSelections({ [`${variable}Values`]: [value] });
  }

  private getViewModel(selections: ExploreSelections): ViewModel {
    const compareBy =
      variables.find(
        (variable) => selections[`${variable}Use`] === FilterType.disaggregate
      ) ?? JobProperty.field;
    const valueOptions = this.getChoiceOptions(compareBy).filter(
      // "All" is always 100% when values are percentages
      (x) => !(selections.valueType === ValueType.percent && x.key === 'All')
    );
    return {
      compareBy,
      valuesLabel: variableLabels[compareBy].many,
      valueOptions,
      selectedValues: selections[`${compareBy}Values`],
      filters: variables
        .filter((variable) => variable !== compareBy)
        .map((variable) => ({
          variable,
          label: variableLabels[variable].one,
          options: this.getChoiceOptions(variable),
          selected: selections[`${variable}Values`][0],
        })),
    };
  }

  private getChoiceOptions(variable: EntityCategory): ChoiceOption[] {
    if (variable === JobProperty.field) {
      return fieldValueOptions.map((x) => ({
        key: x.value,
        label: x.value,
        color: x.color,
      }));
    }
    const options: VariableOption[] =
      variable === JobProperty.tenure ? tenureValueOptions : rankValueOptions;
    return options.map((x) => ({ key: x.label, label: x.label }));
  }
}
