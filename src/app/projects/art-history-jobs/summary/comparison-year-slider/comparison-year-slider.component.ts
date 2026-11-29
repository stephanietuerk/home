import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { format } from 'd3';
import noUiSlider, { API } from 'nouislider';

/**
 * A single-handle year slider for choosing which year the summary table
 * compares against the average. Styled to match the Explore section's year
 * slider.
 */
@Component({
  selector: 'app-comparison-year-slider',
  templateUrl: './comparison-year-slider.component.html',
  styleUrls: [
    '../../styles/noui-art-history.scss',
    './comparison-year-slider.component.scss',
  ],
  encapsulation: ViewEncapsulation.None,
})
export class ComparisonYearSliderComponent implements OnInit, OnDestroy {
  @Input({ required: true }) min: number;
  @Input({ required: true }) max: number;
  @Input({ required: true }) value: number;
  @Output() yearChange = new EventEmitter<number>();
  @ViewChild('slider', { static: true }) slider: ElementRef<HTMLElement>;
  private sliderApi: API;

  ngOnInit(): void {
    this.sliderApi = noUiSlider.create(this.slider.nativeElement, {
      start: this.value,
      connect: false,
      range: { min: this.min, max: this.max },
      step: 1,
      tooltips: true,
      format: {
        to: (value: number) => format('.0f')(value),
        from: (value: string) => +value,
      },
      handleAttributes: [{ 'aria-label': 'Comparison year' }],
      pips: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        mode: 'steps' as any,
        density: 0,
        // Ticks every five years only (values are hidden by the shared styles)
        filter: (value: number) => (value % 5 === 0 ? 1 : -1),
      },
    });
    this.slider.nativeElement.classList.add(
      'noUi-art-history',
      'noUi-comparison-year'
    );
    this.sliderApi.on('set', (values: (string | number)[]) => {
      this.yearChange.emit(+values[0]);
    });
  }

  ngOnDestroy(): void {
    this.sliderApi?.destroy();
  }
}
