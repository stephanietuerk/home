import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { format } from 'd3';
import { ElementSpacing } from 'src/app/core/models/charts.model';
import {
  VicXQuantitativeAxisConfigBuilder,
  VicXyAxisModule,
  VicYQuantitativeAxisConfigBuilder,
} from '../../../../../shared/components/viz/axes';
import {
  VicChartConfigBuilder,
  VicChartModule,
} from '../../../../../shared/components/viz/charts';
import { HoverMoveAction } from '../../../../../shared/components/viz/events';
import {
  LinesEventOutput,
  LinesHoverMoveDefaultMarkersStyles,
  LinesHoverMoveDirective,
  LinesHoverMoveEmitTooltipData,
  VicLinesConfigBuilder,
  VicLinesModule,
} from '../../../../../shared/components/viz/lines';
import {
  VicQuantitativeRulesConfigBuilder,
  VicQuantitativeRulesModule,
} from '../../../../../shared/components/viz/quantitative-rules';
import {
  VicHtmlTooltipConfigBuilder,
  VicHtmlTooltipModule,
} from '../../../../../shared/components/viz/tooltips';
import { artHistoryFormatSpecifications } from '../../../art-history-jobs.constants';
import { ValueType } from '../../explore-selections/explore-selections.model';
import {
  ExplorePanelContext,
  ExploreSeries,
  ExploreSeriesDatum,
} from '../explore-small-multiples.model';

// Set apart from field colors
const smallSeriesColor = 'var(--color-neutral-70)';

const formats = artHistoryFormatSpecifications.explore.chart;

/**
 * Jobs listed under more than one field are split among them, so counts can be
 * fractional. Show whole counts as integers and anything else to one decimal.
 */
function formatCount(value: number, sign = false): string {
  const isWhole = Math.abs(value - Math.round(value)) < 1e-9;
  return format(`${sign ? '+' : ''},.${isWhole ? 0 : 1}f`)(value);
}

@Component({
  selector: 'app-explore-multiple-panel',
  imports: [
    CommonModule,
    VicChartModule,
    VicLinesModule,
    VicXyAxisModule,
    VicQuantitativeRulesModule,
    VicHtmlTooltipModule,
  ],
  providers: [
    VicChartConfigBuilder,
    VicLinesConfigBuilder,
    VicXQuantitativeAxisConfigBuilder,
    VicYQuantitativeAxisConfigBuilder,
    VicQuantitativeRulesConfigBuilder,
    VicHtmlTooltipConfigBuilder,
  ],
  templateUrl: './explore-multiple-panel.component.html',
  styleUrl: './explore-multiple-panel.component.scss',
  // Tooltip renders in an overlay outside this component
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExploreMultiplePanelComponent {
  series = input.required<ExploreSeries>();
  context = input.required<ExplorePanelContext>();

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private chart = inject(VicChartConfigBuilder);
  private lines = inject(VicLinesConfigBuilder<ExploreSeriesDatum>);
  private xAxis = inject(VicXQuantitativeAxisConfigBuilder<Date>);
  private yAxis = inject(VicYQuantitativeAxisConfigBuilder<number>);
  private rules = inject(VicQuantitativeRulesConfigBuilder<number>);
  private tooltip = inject(VicHtmlTooltipConfigBuilder);

  margin: ElementSpacing = { top: 8, right: 8, bottom: 24, left: 36 };
  hoverActions: HoverMoveAction<LinesHoverMoveDirective<ExploreSeriesDatum>>[] =
    [
      // Not the default line styles, which grey out the other runs of years
      new LinesHoverMoveDefaultMarkersStyles(),
      new LinesHoverMoveEmitTooltipData(),
    ];
  tooltipData = signal<LinesEventOutput<ExploreSeriesDatum> | null>(null);

  chartConfig = this.chart
    .margin(this.margin)
    // The most the chart can grow to; it otherwise fills its grid column
    .width(560)
    .height(140)
    .resize({ width: true, height: false })
    .getConfig();

  linesConfig = computed(() => {
    const { valueType, yDomain } = this.context();
    const series = this.series();
    return (
      this.lines
        .data(series.data)
        .xDate((x) =>
          x
            .valueAccessor((d) => d.year)
            // Not from the data, which can be missing years
            .domain(this.context().xTickValues as [Date, Date])
            .formatSpecifier(formats.value.year)
        )
        .y((y) =>
          y
            .valueAccessor((d) => d[valueType])
            .domain(yDomain)
            .formatSpecifier(formats.value[valueType])
        )
        .stroke((stroke) =>
          stroke.color((color) =>
            // A line for each run of years, so gaps aren't drawn across
            color
              .valueAccessor((d) => `${series.name} ${d.run}`)
              .scale(() => this.lineColor())
          )
        )
        // Hidden until hover, unless it's a lone year; the default hover styles then show only the
        // point nearest the pointer, enlarged
        .pointMarkers((markers) =>
          markers
            .display((d) => d.isLone)
            .radius(2)
            .growByOnHover(1.5)
            .class((d) => (d.isLone ? 'is-lone' : ''))
        )
        .getConfig()
    );
  });

  rulesConfig = computed(() =>
    this.rules
      .data(
        this.series().compareValue === null ? [] : [this.series().compareValue]
      )
      .orientation('horizontal')
      .color('currentColor')
      .stroke((stroke) => stroke.dasharray('3 3').width(1))
      .getConfig()
  );

  xAxisConfig = computed(() =>
    this.xAxis
      .ticks((ticks) =>
        ticks
          .values(this.context().xTickValues)
          .format(formats.tick.year)
          // No end caps, so the axis line reads as a plain 0 baseline
          .sizeOuter(0)
      )
      .getConfig()
  );

  yAxisConfig = computed(() =>
    this.yAxis
      .ticks((ticks) =>
        ticks.count(3).format(formats.tick[this.context().valueType])
      )
      .baseline((baseline) => baseline.display(false))
      .grid()
      .getConfig()
  );

  tooltipConfig = computed(() => {
    const data = this.tooltipData();
    return this.tooltip
      .panelClass('explore-panel-tooltip')
      .show(!!data)
      .linesPosition([
        {
          overlayX: 'start',
          offsetX: data?.positionX,
          // The library places the tooltip's bottom edge at this point;
          // leave room for the hover dot
          offsetY: data ? data.positionY - 8 : 0,
        },
      ])
      .getConfig();
  });

  /** The hovered point's position in the window, for the tooltip's styles */
  tooltipX = computed(() => {
    const data = this.tooltipData();
    if (!data) return null;
    const { left } = this.host.nativeElement.getBoundingClientRect();
    return `${left + data.positionX}px`;
  });

  endValueLabel = computed(() =>
    this.context().valueType === ValueType.percent
      ? format(formats.value.percent)(this.series().endValue)
      : formatCount(this.series().endValue)
  );

  overallShareLabel = computed(() =>
    format('.0%')(this.series().overall.share)
  );

  overallTotalLabel = computed(() => formatCount(this.series().overall.total));

  lineColor = computed(() =>
    this.series().overall?.isSmall ? smallSeriesColor : this.series().color
  );

  changeLabel = computed(() => {
    const change = this.series().change;
    if (this.context().valueType === ValueType.percent) {
      return `${format('+.1f')(change * 100)} pts`;
    }
    return formatCount(change, true);
  });

  /**
   * The hovered point's values. In percent mode, the percent plus the count it
   * comes from and the total it's a share of ("1.5 of 54 jobs").
   */
  tooltipValues = computed(() => {
    const data = this.tooltipData();
    if (!data) return null;
    const { count, total } = data.datum;
    if (this.context().valueType === ValueType.percent) {
      return {
        percent: data.values.y,
        count: formatCount(count),
        total: total === undefined ? null : formatCount(total),
      };
    }
    return { percent: null, count: formatCount(count), total: null };
  });
}
