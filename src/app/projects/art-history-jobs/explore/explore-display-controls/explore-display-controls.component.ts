import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable, filter, map } from 'rxjs';
import { ExploreDataService } from '../explore-data.service';
import { valueTypeOptions } from '../explore-selections/explore-selections.constants';
import { ValueType } from '../explore-selections/explore-selections.model';
import {
  SegmentedControlComponent,
  SegmentedControlOption,
} from '../../../../shared/components/segmented-control/segmented-control.component';
import { YearsSelectionComponent } from './years-selection/years-selection.component';

interface ViewModel {
  valueType: keyof typeof ValueType;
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
    this.vm$ = this.dataService.selections$.pipe(
      filter((selections) => !!selections),
      map((selections) => ({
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
