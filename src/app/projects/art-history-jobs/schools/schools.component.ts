import { BreakpointObserver } from '@angular/cdk/layout';
import { OverlayModule, OverlayRef } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  inject,
  ViewEncapsulation,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatExpansionModule } from '@angular/material/expansion';
import { map } from 'rxjs';
import { SvgIconComponent } from '../../../shared/components/svg-icon/svg-icon.component';
import { SubstringHighlightDirective } from '../../../shared/directives/substring-highlight.directive';
import { ColorForFieldPipe } from '../art-history-fields.pipe';
import { narrowViewport } from '../art-history-jobs.constants';
import { SchoolChartComponent } from './school-chart/school-chart.component';
import { SchoolFiltersComponent } from './school-filters/school-filters.component';
import { SchoolsDataService } from './schools-data.service';
import { SchoolJobCountPipe } from './school-job-count.pipe';

@Component({
  selector: 'app-schools',
  imports: [
    CommonModule,
    SchoolFiltersComponent,
    MatExpansionModule,
    SchoolChartComponent,
    SubstringHighlightDirective,
    ColorForFieldPipe,
    OverlayModule,
    SvgIconComponent,
    SchoolJobCountPipe,
  ],
  templateUrl: './schools.component.html',
  styleUrls: ['./schools.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class SchoolsComponent {
  panelIsOpen: boolean[] = [true];
  overlayRef: OverlayRef;
  /** Schools shown per country before "Show all" */
  readonly initialSchoolCount = toSignal(
    inject(BreakpointObserver)
      .observe(narrowViewport)
      .pipe(map(({ matches }) => (matches ? 10 : 40))),
    { requireSync: true }
  );
  private expandedCountries = signal<ReadonlySet<string>>(new Set());

  constructor(public dataService: SchoolsDataService) {}

  // Touches hover a field and never leave it, so only a mouse or pen previews
  onFieldHover(event: PointerEvent, field: string | null): void {
    if (event.pointerType !== 'touch') {
      this.dataService.setHoveredField(field);
    }
  }

  isCountryExpanded(country: string): boolean {
    return this.expandedCountries().has(country);
  }

  toggleCountryExpanded(country: string, event: Event): void {
    const wasExpanded = this.isCountryExpanded(country);
    this.expandedCountries.update((current) => {
      const next = new Set(current);
      if (wasExpanded) {
        next.delete(country);
      } else {
        next.add(country);
      }
      return next;
    });
    // After collapsing a long list, bring the country back into view rather
    // than leaving the reader far below it
    if (wasExpanded) {
      (event.target as HTMLElement)
        .closest('.country-expansion-panel')
        ?.scrollIntoView({ block: 'start' });
    }
  }

  @HostListener('document:keydown.escape')
  clearPinnedField(): void {
    this.dataService.clearPinnedField();
  }
}
