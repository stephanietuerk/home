import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { combineLatest, debounceTime, filter, map, Observable } from 'rxjs';
import { JobDatum, JobProperty } from '../../art-history-data.model';
import { ArtHistoryFieldsService } from '../../art-history-fields.service';
import { EntityCategory } from '../explore-data.model';
import { ExploreDataService } from '../explore-data.service';
import { ExploreSelections } from '../explore-selections/explore-selections.model';
import { ExploreMultiplePanelComponent } from './explore-multiple-panel/explore-multiple-panel.component';
import {
  ExplorePanelContext,
  ExploreSeries,
} from './explore-small-multiples.model';

interface ViewModel {
  title: string;
  series: ExploreSeries[];
  context: ExplorePanelContext;
  emptyMessage: string;
}

const pluralLabels: Record<EntityCategory, string> = {
  field: 'fields',
  tenure: 'tenure statuses',
  rank: 'ranks',
};

@Component({
  selector: 'app-explore-small-multiples',
  imports: [CommonModule, ExploreMultiplePanelComponent],
  templateUrl: './explore-small-multiples.component.html',
  styleUrl: './explore-small-multiples.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExploreSmallMultiplesComponent {
  private dataService = inject(ExploreDataService);
  private fieldsService = inject(ArtHistoryFieldsService);
  vm$: Observable<ViewModel>;

  constructor() {
    this.vm$ = combineLatest([
      this.dataService.acrossTimeData$,
      this.dataService.selections$,
      this.dataService.entityCategory$,
    ]).pipe(
      // acrossTimeData$ and selections$ emit separately for one change
      debounceTime(0),
      filter(([data, selections]) => !!data && !!selections),
      map(([data, selections, entityCategory]) =>
        this.getViewModel(data, selections, entityCategory)
      )
    );
  }

  private getViewModel(
    data: JobDatum[],
    selections: ExploreSelections,
    entityCategory: EntityCategory
  ): ViewModel {
    const valueType = selections.valueType;
    const series = this.getSeries(data, selections, entityCategory);
    const maxValue = Math.max(
      0,
      ...series.flatMap((s) => s.data.map((d) => d[valueType] ?? 0))
    );
    const compareLabel = selections.changeIsAverage
      ? 'avg.'
      : `${selections.years.start}`;
    const titleParts = this.dataService.getChartTitle(
      entityCategory,
      selections
    );
    return {
      title: [
        `${titleParts.valueType === 'percent' ? 'Percent' : 'Count'} of`,
        titleParts.fields,
        titleParts.tenureAndRank.trim(),
        'jobs',
        titleParts.disaggregation,
        `${selections.years.start}–${selections.years.end}`,
      ]
        .filter((x) => !!x)
        .join(' '),
      series,
      context: {
        valueType,
        yDomain: [0, maxValue || 1],
        xTickValues: this.getXTickValues(series),
        endYear: selections.years.end,
        compareLabel,
      },
      emptyMessage: `Select at least one of the ${pluralLabels[entityCategory]} above to see charts.`,
    };
  }

  private getXTickValues(series: ExploreSeries[]): Date[] {
    const years = series[0]?.data.map((d) => d.year) ?? [];
    return years.length ? [years[0], years[years.length - 1]] : [];
  }

  private getSeries(
    data: JobDatum[],
    selections: ExploreSelections,
    entityCategory: EntityCategory
  ): ExploreSeries[] {
    const valueType = selections.valueType;
    const groups = new Map<string, JobDatum[]>();
    data.forEach((d) => {
      // rank is a string by this point (see transformDataRankToString)
      const key = String(d[entityCategory]);
      groups.set(key, [...(groups.get(key) ?? []), d]);
    });
    const series = [...groups.entries()].map(([name, values]) => {
      const sorted = values
        .slice()
        .sort((a, b) => a.year.getTime() - b.year.getTime());
      const getValue = (d: JobDatum) => d?.[valueType] ?? 0;
      const end = sorted.find(
        (d) => d.year.getUTCFullYear() === selections.years.end
      );
      const start = sorted.find(
        (d) => d.year.getUTCFullYear() === selections.years.start
      );
      const endValue = getValue(end);
      const compareValue = selections.changeIsAverage
        ? sorted.reduce((acc, d) => acc + getValue(d), 0) / sorted.length
        : getValue(start);
      return {
        name,
        color: this.fieldsService.getColorForField(
          entityCategory === JobProperty.field
            ? name
            : selections.fieldValues[0]
        ),
        data: sorted,
        endValue,
        compareValue,
        change: endValue - compareValue,
      };
    });
    return series.sort((a, b) => b.endValue - a.endValue);
  }
}
