import { BreakpointObserver } from '@angular/cdk/layout';
import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostBinding,
  OnInit,
  ViewEncapsulation,
} from '@angular/core';
import { max, rollup, sum } from 'd3';
import { isEqual } from 'lodash-es';
import {
  BehaviorSubject,
  combineLatest,
  distinctUntilChanged,
  map,
  Observable,
} from 'rxjs';
import { grayLightest } from 'src/app/core/constants/colors.constants';
import { ElementSpacing } from '../../../../core/models/charts.model';
import {
  VicXQuantitativeAxisConfig,
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYQuantitativeAxisConfig,
  VicYQuantitativeAxisConfigBuilder,
} from '../../../../shared/components/viz/axes';
import {
  ChartConfig,
  VicChartConfigBuilder,
  VicChartModule,
} from '../../../../shared/components/viz/charts';
import { HoverMoveAction } from '../../../../shared/components/viz/events';
import {
  StackedAreaConfig,
  StackedAreaEventOutput,
  StackedAreaHoverMoveDirective,
  StackedAreaHoverMoveEmitTooltipData,
  VicStackedAreaConfigBuilder,
  VicStackedAreaModule,
} from '../../../../shared/components/viz/stacked-area';
import {
  HtmlTooltipConfig,
  VicHtmlTooltipConfigBuilder,
  VicHtmlTooltipModule,
} from '../../../../shared/components/viz/tooltips';
import { VicXyFillModule } from '../../../../shared/components/viz/xy-fill';
import { narrowViewport } from '../../art-history-jobs.constants';
import { JobDatum, JobTableDatum } from '../../art-history-data.model';
import { ArtHistoryFieldsService } from '../../art-history-fields.service';
import { artHistoryFormatSpecifications } from '../../art-history-jobs.constants';
import { ArtHistorySummaryService } from '../art-history-summary-sort.service';
import { ChartSort } from '../summary.component';
import { GetTotalFromDataPipe } from './get-total-from-data.pipe';

interface ViewModel {
  chartConfig: ChartConfig;
  dataConfig: StackedAreaConfig<JobDatum, string>;
  xAxisConfig: VicXQuantitativeAxisConfig<Date>;
  yAxisConfig: VicYQuantitativeAxisConfig<number>;
  inProgressRange: [Date, Date];
}

@Component({
  selector: 'app-summary-chart',
  imports: [
    CommonModule,
    VicChartModule,
    VicStackedAreaModule,
    VicXyFillModule,
    VicXyAxisModule,
    VicHtmlTooltipModule,
    GetTotalFromDataPipe,
  ],
  templateUrl: './summary-chart.component.html',
  styleUrls: ['./summary-chart.component.scss'],
  providers: [
    VicChartConfigBuilder,
    VicStackedAreaConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicHtmlTooltipConfigBuilder,
  ],
  encapsulation: ViewEncapsulation.None,
})
export class SummaryChartComponent implements OnInit {
  vm$: Observable<ViewModel>;
  width = 700;
  height = { wide: 680, narrow: 360 };
  margin: ElementSpacing = { top: 8, right: 0, bottom: 36, left: 32 };
  tooltipConfig: BehaviorSubject<HtmlTooltipConfig> =
    new BehaviorSubject<HtmlTooltipConfig>(null);
  tooltipConfig$ = this.tooltipConfig
    .asObservable()
    .pipe(distinctUntilChanged((a, b) => isEqual(a, b)));
  tooltipData: BehaviorSubject<StackedAreaEventOutput<JobDatum, string>> =
    new BehaviorSubject<StackedAreaEventOutput<JobDatum, string>>(null);
  tooltipData$ = this.tooltipData.asObservable();
  hoverAndMoveActions: HoverMoveAction<
    StackedAreaHoverMoveDirective<JobDatum, string>
  >[] = [new StackedAreaHoverMoveEmitTooltipData()];
  /** The hovered year's position in the window, for the tooltip's styles */
  tooltipX: string;
  chartBackgroundColor = grayLightest;
  inProgressPatternId = 'summary-chart-in-progress-hatch';
  inProgressColor = `url(#${this.inProgressPatternId})`;

  // Lets the parent layout line up the x-axis with the bottom of the table.
  @HostBinding('style.--chart-margin-bottom')
  get chartMarginBottom(): string {
    return `${this.margin.bottom}px`;
  }

  constructor(
    private summaryService: ArtHistorySummaryService,
    private chart: VicChartConfigBuilder,
    private stackedArea: VicStackedAreaConfigBuilder<JobDatum, string>,
    private xAxisQuantitative: VicXQuantitativeAxisConfigBuilder<Date>,
    private yAxisQuantitative: VicYQuantitativeAxisConfigBuilder<number>,
    private tooltip: VicHtmlTooltipConfigBuilder,
    private fieldsService: ArtHistoryFieldsService,
    private host: ElementRef<HTMLElement>,
    private breakpoints: BreakpointObserver
  ) {}

  ngOnInit(): void {
    this.setViewModel();
  }

  setViewModel(): void {
    this.vm$ = combineLatest([
      this.summaryService.jobsData$,
      this.summaryService.sortedTableData$,
      this.summaryService.displayedFields$,
      this.breakpoints.observe(narrowViewport).pipe(map((x) => x.matches)),
    ]).pipe(
      map(([data, sortedTableData, displayedFields, isNarrow]) => {
        const chartData = this.getChartData(data);
        const chartSort = this.getChartSort(sortedTableData, displayedFields);
        return this.getViewModel(chartData, chartSort, isNarrow);
      })
    );
  }

  getChartData(data: JobDatum[]): JobDatum[] {
    // Holds every field; the color dimension's domain decides which are drawn.
    const filteredData = data.filter(
      (x) => x.tenure === 'All' && x.rank[0] === 'All'
    );
    return filteredData;
  }

  /**
   * The x range covering the job cycle still in progress: from the last
   * complete year to the most recent year in the data.
   */
  getInProgressRange(data: JobDatum[]): [Date, Date] {
    const years = [...new Set(data.map((d) => d.year.getTime()))].sort(
      (a, b) => a - b
    );
    return [
      new Date(years[years.length - 2]),
      new Date(years[years.length - 1]),
    ];
  }

  /**
   * The top of the full stack, so the y-axis stays the same when only some
   * fields are shown.
   */
  getMaxStackTotal(data: JobDatum[]): number {
    const totalsByYear = rollup(
      data.filter((x) => x.field !== 'All'),
      (values) => sum(values, (d) => d.count),
      (d) => d.year.getUTCFullYear()
    );
    return max(totalsByYear.values());
  }

  /**
   * The order to stack the displayed fields in (all fields when
   * displayedFields is null): the table's order, top row on top.
   */
  getChartSort(
    tableData: JobTableDatum[],
    displayedFields: string[] | null
  ): ChartSort {
    const order = this.getKeyOrder(tableData).filter(
      (x) => !displayedFields || displayedFields.includes(x)
    );
    const func = this.getStackSortFunction([...order].reverse());
    return {
      function: func,
      categoryOrder: order,
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getStackSortFunction(orderedFields: string[]): (series: any) => number[] {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (series: any): number[] => {
      let n = series.length;
      const o = new Array(n);
      const fields = orderedFields;
      while (--n >= 0) {
        o[fields.indexOf(series[n].key)] = n;
      }
      return o;
    };
  }

  getKeyOrder(rows: JobTableDatum[]): string[] {
    return rows.map((x) => x.field).filter((x) => x !== 'All');
  }

  getViewModel(
    data: JobDatum[],
    chartSort: ChartSort,
    isNarrow: boolean
  ): ViewModel {
    const visibleFields = chartSort.categoryOrder;

    const chartConfig = this.chart
      .margin(this.margin)
      .width(this.width)
      .height(isNarrow ? this.height.narrow : this.height.wide)
      .resize({ width: true, height: false })
      .getConfig();

    const xAxisConfig = this.xAxisQuantitative
      .ticks((ticks) =>
        ticks.format(artHistoryFormatSpecifications.summary.chart.tick.year)
      )
      .getConfig();

    const yAxisConfig = this.yAxisQuantitative
      .ticks((ticks) =>
        ticks
          .format(artHistoryFormatSpecifications.summary.chart.tick.count)
          .count(5)
      )
      .baseline((baseline) => baseline.display(false))
      .getConfig();

    const dataConfig = this.stackedArea
      .data(data)
      .xDate((dimension) =>
        dimension
          .valueAccessor((d) => d.year)
          .formatSpecifier(
            artHistoryFormatSpecifications.summary.chart.value.year
          )
      )
      .y((dimension) =>
        dimension
          .valueAccessor((d) => d.count)
          .domain([0, this.getMaxStackTotal(data)])
          .formatSpecifier(
            artHistoryFormatSpecifications.summary.chart.value.count
          )
      )
      .color((dimension) =>
        dimension
          .valueAccessor((d) => d.field)
          .domain(visibleFields)
          .scale((d) => this.fieldsService.getColorForField(d))
      )
      .stackOrder(visibleFields.length > 1 ? chartSort.function : null)
      .categoricalOrder(visibleFields)
      .getConfig();

    return {
      chartConfig,
      dataConfig,
      xAxisConfig,
      yAxisConfig,
      inProgressRange: this.getInProgressRange(data),
    };
  }

  updateTooltipForNewOutput(
    data: StackedAreaEventOutput<JobDatum, string>
  ): void {
    this.updateTooltipData(data);
    this.updateTooltipConfig(data);
  }

  updateTooltipData(data: StackedAreaEventOutput<JobDatum, string>): void {
    if (data) {
      const { left } = this.host.nativeElement.getBoundingClientRect();
      this.tooltipX = `${left + data.positionX}px`;
    }
    this.tooltipData.next(data);
  }

  updateTooltipConfig(data: StackedAreaEventOutput<JobDatum, string>): void {
    const config = this.tooltip
      .panelClass('summary-chart-tooltip')
      .size((size) => size.minWidth(130))
      .offsetFromOriginPosition((position) => {
        if (!data) {
          return null;
        }
        return position.offsetX(data.positionX).offsetY(this.margin.top);
      })
      .show(!!data)
      .getConfig();
    this.tooltipConfig.next(config);
  }
}
