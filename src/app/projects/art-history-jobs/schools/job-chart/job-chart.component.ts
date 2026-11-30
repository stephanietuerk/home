import { CdkConnectedOverlay, OverlayModule } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import { Component, Input, ViewChild } from '@angular/core';
import { VicHtmlTooltipConfigBuilder } from '../../../../shared/components/viz/tooltips/html-tooltip/config/html-tooltip-builder';
import { VicHtmlTooltipModule } from '../../../../shared/components/viz/tooltips/html-tooltip/html-tooltip.module';
import { JobsBySchoolDatum } from '../../art-history-data.model';
import { ColorForFieldPipe } from '../../art-history-fields.pipe';
import { ArtHistoryFieldsService } from '../../art-history-fields.service';
import { SchoolsDataService } from '../schools-data.service';

@Component({
  selector: 'app-job-chart',
  imports: [
    CommonModule,
    VicHtmlTooltipModule,
    ColorForFieldPipe,
    OverlayModule,
  ],
  providers: [VicHtmlTooltipConfigBuilder],
  templateUrl: './job-chart.component.html',
  styleUrls: ['./job-chart.component.scss'],
})
export class JobChartComponent {
  @Input() job: JobsBySchoolDatum;
  @Input() year: string;
  @Input() isFirstColumn: boolean;
  @ViewChild(CdkConnectedOverlay) tooltip: CdkConnectedOverlay;
  showTooltip: boolean = false;
  /** Closest the tooltip gets to the sides of the window */
  private readonly windowMargin = 4;

  constructor(
    public fieldsService: ArtHistoryFieldsService,
    public schools: SchoolsDataService
  ) {}

  onHover(event: PointerEvent, isOver: boolean): void {
    if (event.pointerType !== 'touch') {
      this.showTooltip = isOver;
    }
  }

  // Taps toggle the tooltip, since a touch "leaves" as soon as it ends. (A
  // touch that turns into a scroll doesn't send pointerup.)
  onPointerUp(event: PointerEvent): void {
    if (event.pointerType === 'touch') {
      this.showTooltip = !this.showTooltip;
    }
  }

  onOutsideClick(event: MouseEvent, square: HTMLElement): void {
    if (!square.contains(event.target as Node)) {
      this.showTooltip = false;
    }
  }

  /**
   * Slides the tooltip sideways just enough to stay in the window. The styles
   * move the arrow back by the same amount, so it stays on the square. (The
   * overlay's own push option would also push down, over the square.)
   */
  keepTooltipInWindow(): void {
    const element = this.tooltip.overlayRef.overlayElement;
    const { left, right } = element.getBoundingClientRect();
    const maxRight = document.documentElement.clientWidth - this.windowMargin;
    const shift =
      Math.max(0, this.windowMargin - left) - Math.max(0, right - maxRight);
    element.style.setProperty('--tooltip-shift', `${shift}px`);
  }
}
