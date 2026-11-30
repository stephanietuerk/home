import { AsyncPipe, CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import {
  XyChartComponent,
  XyChartScales,
} from '../charts/xy-chart/xy-chart.component';

type FillRangeValue = number | Date;

interface FillRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Fills a rectangular region of an XY chart's plot area.
 *
 * By default, fills the entire plot area (a chart background). Provide
 * `xRange` and/or `yRange`, in data values, to fill only part of the plot
 * area, such as a band behind a span of dates. A dimension without a range
 * spans the full plot area in that direction.
 *
 * Can be used more than once in a chart. Elements are drawn in template
 * order, so place fills before the marks they should sit behind, or after
 * marks (usually with a `mixBlendMode`) to tint them.
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '[vic-xy-fill]',
  templateUrl: './xy-fill.component.html',
  styleUrls: ['./xy-fill.component.scss'],
  host: {
    class: 'vic-xy-fill',
  },
  imports: [AsyncPipe, CommonModule],
})
export class XyFillComponent {
  @Input() color = 'whitesmoke';
  /**
   * OPTIONAL. The CSS mix-blend-mode of the fill. Useful when the fill is
   * drawn on top of marks, for example 'multiply' to tint them.
   *
   * @default 'normal'
   */
  @Input() mixBlendMode = 'normal';
  /**
   * OPTIONAL. The [start, end] of the fill along the x axis, in data values.
   * Values outside the chart's x domain are clamped to the plot area.
   *
   * @default the full width of the plot area
   */
  @Input() xRange: [FillRangeValue, FillRangeValue] | null = null;
  /**
   * OPTIONAL. The [start, end] of the fill along the y axis, in data values.
   * Values outside the chart's y domain are clamped to the plot area.
   *
   * @default the full height of the plot area
   */
  @Input() yRange: [FillRangeValue, FillRangeValue] | null = null;

  constructor(public chart: XyChartComponent) {}

  getRect(scales: XyChartScales): FillRect {
    const [x0, x1] = this.getPixelExtent(scales.x, this.xRange);
    const [y0, y1] = this.getPixelExtent(scales.y, this.yRange);
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  }

  /**
   * Returns [min, max] pixel positions for a range, clamped to the scale's
   * range (the plot area). With no range, returns the full plot extent.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private getPixelExtent(scale: any, range: [FillRangeValue, FillRangeValue]) {
    const plot = scale.range() as number[];
    const plotMin = Math.min(...plot);
    const plotMax = Math.max(...plot);
    if (!range) {
      return [plotMin, plotMax];
    }
    const clamp = (px: number) => Math.min(Math.max(px, plotMin), plotMax);
    const a = clamp(scale(range[0]));
    const b = clamp(scale(range[1]));
    return [Math.min(a, b), Math.max(a, b)];
  }
}
