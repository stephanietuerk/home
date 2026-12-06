import { Injectable } from '@angular/core';
import { max, min } from 'd3';
import { cloneDeep, isEqual } from 'lodash-es';
import {
  BehaviorSubject,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  Observable,
} from 'rxjs';
import { Sort } from '../../../core/enums/sort.enum';
import { SortUtils } from '../../../core/utilities/sort.utils';
import { TableHeader } from '../../../shared/components/table/table.model';
import { JobDatum, JobTableDatum } from '../art-history-data.model';
import { ArtHistoryDataService } from '../art-history-data.service';
import { artHistoryFields } from '../art-history-fields.constants';
import { ActiveTableSort } from './summary-table/summary-table.component';
import { tableHeaders } from './summary-table/summary-table.constants';

export interface SummaryYearInfo {
  firstYear: number;
  /** The most recent complete year; the year after it is still in progress. */
  lastCompleteYear: number;
  inProgressYear: number;
}

@Injectable({
  providedIn: 'root',
})
export class ArtHistorySummaryService {
  jobsData$: Observable<JobDatum[]>;
  sortedTableData$: Observable<JobTableDatum[]>;
  private activeSort = new BehaviorSubject<ActiveTableSort>(null);
  activeSort$ = this.activeSort.asObservable();
  private orderedFields = new BehaviorSubject<string[]>(null);
  private hoveredField = new BehaviorSubject<string | null>(null);
  // null means "use the last complete year"
  private comparisonYear = new BehaviorSubject<number | null>(null);
  yearInfo$: Observable<SummaryYearInfo>;
  selectedComparisonYear$: Observable<number>;
  hoveredField$ = this.hoveredField.asObservable().pipe(distinctUntilChanged());
  // Fields the user clicked to build their own stack. Empty means all fields.
  private selectedFields = new BehaviorSubject<string[]>([]);
  selectedFields$ = this.selectedFields
    .asObservable()
    .pipe(distinctUntilChanged((a, b) => isEqual(a, b)));
  /**
   * The fields the chart stacks, or null for all of them. A hovered row
   * previews adding that field to the selection; with nothing selected it
   * shows the hovered field on its own. Hovering 'All' previews the full stack.
   */
  displayedFields$: Observable<string[] | null> = combineLatest([
    this.hoveredField$,
    this.selectedFields$,
  ]).pipe(
    map(([hovered, selected]) => {
      if (hovered === 'All') {
        return null;
      }
      if (hovered && !selected.includes(hovered)) {
        return [...selected, hovered];
      }
      return selected.length ? selected : null;
    }),
    distinctUntilChanged((a, b) => isEqual(a, b))
  );
  orderedFields$ = this.orderedFields.asObservable();
  tableHeaders: TableHeader[] = tableHeaders;

  constructor(private dataService: ArtHistoryDataService) {}

  initData(): void {
    if (!this.jobsData$) {
      this.jobsData$ = this.dataService.data$.pipe(
        filter((data): data is JobDatum[] => !!data)
      );
      this.yearInfo$ = this.jobsData$.pipe(
        map((data) => this.getYearInfo(data))
      );
      this.selectedComparisonYear$ = combineLatest([
        this.yearInfo$,
        this.comparisonYear,
      ]).pipe(
        map(([yearInfo, year]) => year ?? yearInfo.lastCompleteYear),
        distinctUntilChanged()
      );
    }
  }

  getYearInfo(data: JobDatum[]): SummaryYearInfo {
    const years = data.map((x) => x.year.getUTCFullYear());
    // The most recent year in the data is the job cycle still in progress.
    const inProgressYear = max(years);
    return {
      firstYear: min(years),
      lastCompleteYear: inProgressYear - 1,
      inProgressYear,
    };
  }

  initSort(): void {
    const activeSort = this.tableHeaders.find((h) => h.sort.direction !== null);
    if (activeSort) {
      this.setActiveSort({
        id: activeSort.id,
        sort: activeSort.sort,
      });
    }
  }

  initTableData(): void {
    this.sortedTableData$ = combineLatest([
      this.jobsData$,
      this.activeSort$,
      this.selectedComparisonYear$,
    ]).pipe(
      map(([data, activeSort, comparisonYear]) => {
        const tableData = this.getTableData(data, comparisonYear);
        return this.getSortedTableData(tableData, activeSort);
      })
    );
  }

  getTableData(data: JobDatum[], comparisonYear: number): JobTableDatum[] {
    // Only complete years count toward the average. The year column shows the
    // selected comparison year, which may be the year still in progress.
    const { lastCompleteYear } = this.getYearInfo(data);
    const filteredData = data.filter(
      (x) => x.tenure === 'All' && x.rank[0] === 'All'
    );
    const fields = cloneDeep(artHistoryFields).map((x) => x.name.full);
    const tableData = fields.map((field) => {
      const fieldData = filteredData.filter((x) => x.field === field);
      const fullYearsData = fieldData.filter(
        (x) => x.year.getUTCFullYear() <= lastCompleteYear
      );
      const avg =
        fullYearsData.reduce((acc, cur) => acc + cur.count, 0) /
        fullYearsData.length;
      const comparisonValue = fieldData.find(
        (x) => x.year.getUTCFullYear() === comparisonYear
      ).count;
      return {
        field,
        avg,
        current: comparisonValue,
        change: avg ? (comparisonValue - avg) / avg : null,
      };
    });
    return tableData;
  }

  getSortedTableData(
    data: JobTableDatum[],
    activeSort: ActiveTableSort
  ): JobTableDatum[] {
    const sorted = cloneDeep(data).sort((a, b) =>
      SortUtils.valueCompare(
        activeSort.sort.direction === Sort.asc,
        a[activeSort.id],
        b[activeSort.id]
      )
    );
    if (activeSort.id === 'field') {
      if (activeSort.sort.direction === Sort.asc) {
        const allIndex = sorted.findIndex((x) => x.field === 'All');
        const all = sorted.splice(allIndex, 1);
        sorted.unshift(all[0]);
      } else {
        const allIndex = sorted.findIndex((x) => x.field === 'All');
        const all = sorted.splice(allIndex, 1);
        sorted.push(all[0]);
      }
    }
    return sorted;
  }

  setActiveSort(activeSort: ActiveTableSort): void {
    this.activeSort.next(activeSort);
  }

  setComparisonYear(year: number): void {
    this.comparisonYear.next(year);
  }

  /** Adds or removes a field. 'All' isn't a field: it clears the selection. */
  toggleSelectedField(field: string): void {
    if (field === 'All') {
      this.clearSelectedFields();
      return;
    }
    const selected = this.selectedFields.value;
    this.selectedFields.next(
      selected.includes(field)
        ? selected.filter((x) => x !== field)
        : [...selected, field]
    );
  }

  clearSelectedFields(): void {
    this.selectedFields.next([]);
  }

  setHoveredField(field: string | null): void {
    this.hoveredField.next(field);
  }

  setOrderedFields(orderedFields: string[]): void {
    this.orderedFields.next(orderedFields);
  }
}
