import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

export interface SegmentedControlOption<T extends string | boolean> {
  label: string;
  value: T;
}

let nextId = 0;

/**
 * A row of mutually exclusive options, built on native radio inputs so that
 * arrow-key navigation and screen-reader semantics come from the browser.
 */
@Component({
  selector: 'app-segmented-control',
  templateUrl: './segmented-control.component.html',
  styleUrl: './segmented-control.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SegmentedControlComponent<T extends string | boolean> {
  options = input.required<SegmentedControlOption<T>[]>();
  value = input.required<T>();
  ariaLabel = input<string>();
  valueChange = output<T>();
  name = `segmented-control-${nextId++}`;
}
