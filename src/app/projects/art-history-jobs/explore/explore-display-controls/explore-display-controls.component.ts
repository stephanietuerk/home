import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable, combineLatest, filter, map } from 'rxjs';
import { ExploreDataService } from '../explore-data.service';
import { getPercentBaseOptions } from '../explore-chart-title';
import {
  canChoosePercentBase,
  isShareOfCategory,
} from '../explore-percent-base';
import { valueTypeOptions } from '../explore-selections/explore-selections.constants';
import {
  PercentBase,
  ValueType,
} from '../explore-selections/explore-selections.model';
import {
  SegmentedControlComponent,
  SegmentedControlOption,
} from '../../../../shared/components/segmented-control/segmented-control.component';
import { YearsSelectionComponent } from './years-selection/years-selection.component';

interface ViewModel {
  valueType: keyof typeof ValueType;
  percentBase: keyof typeof PercentBase;
  /** Empty if there's nothing to choose between */
  percentBaseOptions: SegmentedControlOption<keyof typeof PercentBase>[];
  showChange: boolean;
  changeIsAverage: boolean;
  changeOptions: SegmentedControlOption<boolean>[];
}

@Component({
  selector: 'app-explore-display-controls',
  imports: [CommonModule, SegmentedControlComponent, YearsSelectionComponent],
  templateUrl: './explore-display-controls.component.html',
  styleUrl: './explore-display-controls.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExploreDisplayControlsComponent {
  valueTypeOptions: SegmentedControlOption<keyof typeof ValueType>[] =
    valueTypeOptions;
  vm$: Observable<ViewModel>;

  constructor(public dataService: ExploreDataService) {
    this.vm$ = combineLatest([
      this.dataService.selections$,
      this.dataService.entityCategory$,
    ]).pipe(
      filter(([selections]) => !!selections),
      map(([selections, compareBy]) => ({
        percentBase: selections.percentBase,
        percentBaseOptions: canChoosePercentBase(compareBy, selections)
          ? getPercentBaseOptions(compareBy, selections)
          : [],
        showChange: !isShareOfCategory(compareBy, selections),
        valueType: selections.valueType,
        changeIsAverage: selections.changeIsAverage,
        changeOptions: [
          { label: 'Average', value: true },
          { label: `${selections.years.start}`, value: false },
        ],
      }))
    );
  }
}
