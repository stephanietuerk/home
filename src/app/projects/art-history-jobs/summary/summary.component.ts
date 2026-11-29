import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  TableHeader,
  TableSort,
} from 'src/app/shared/components/table/table.model';
import { VicXyAxisModule } from '../../../shared/components/viz/axes';
import { VicChartModule } from '../../../shared/components/viz/charts/chart.module';
import { VicStackedAreaModule } from '../../../shared/components/viz/stacked-area/stacked-area.module';
import { VicHtmlTooltipModule } from '../../../shared/components/viz/tooltips/html-tooltip/html-tooltip.module';
import { VicXyFillModule } from '../../../shared/components/viz/xy-fill/xy-fill.module';
import { JobTableDatum } from '../art-history-data.model';
import { lastScrapeDate } from '../art-history-jobs.constants';
import { ArtHistorySummaryService } from './art-history-summary-sort.service';
import { ComparisonYearSliderComponent } from './comparison-year-slider/comparison-year-slider.component';
import { SummaryChartComponent } from './summary-chart/summary-chart.component';
import { SummaryTableComponent } from './summary-table/summary-table.component';
import { tableHeaders } from './summary-table/summary-table.constants';

export interface ChartSort {
  function: SortFunction;
  categoryOrder: string[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SortFunction = (series: any) => number[];

@Component({
  selector: 'app-summary',
  imports: [
    CommonModule,
    SummaryChartComponent,
    SummaryTableComponent,
    ComparisonYearSliderComponent,
    VicChartModule,
    VicStackedAreaModule,
    VicXyFillModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
  ],
  templateUrl: './summary.component.html',
  styleUrls: ['./summary.component.scss'],
})
export class SummaryComponent implements OnInit {
  public tableData$: Observable<JobTableDatum[]>;
  tableHeaders$: Observable<TableHeader[]>;
  lastScrapeDate = lastScrapeDate;

  constructor(protected summaryService: ArtHistorySummaryService) {}

  ngOnInit(): void {
    this.summaryService.initData();
    this.summaryService.initSort();
    this.summaryService.initTableData();
    this.setTableHeaders();
  }

  /**
   * Labels the year column with the selected comparison year. Keeps each
   * header's sort object so the table's sort state carries over.
   */
  setTableHeaders(): void {
    this.tableHeaders$ = this.summaryService.selectedComparisonYear$.pipe(
      map((year) =>
        tableHeaders.map((header) =>
          header.id === 'current' ? { ...header, display: `${year}` } : header
        )
      )
    );
  }

  @HostListener('document:keydown.escape')
  clearPinnedField(): void {
    this.summaryService.clearPinnedField();
  }

  /** e.g. 2025 -> "2025–26" */
  formatCycle(year: number): string {
    return `${year}\u2013${String(year + 1).slice(-2)}`;
  }

  handleTableSort(activeSort: { id: string; sort: TableSort }): void {
    this.summaryService.setActiveSort(activeSort);
  }
}
