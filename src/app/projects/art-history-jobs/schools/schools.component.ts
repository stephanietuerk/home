import { OverlayModule, OverlayRef } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  OnInit,
  ViewEncapsulation,
  signal,
} from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { take } from 'rxjs';
import { SvgIconComponent } from '../../../shared/components/svg-icon/svg-icon.component';
import { SubstringHighlightDirective } from '../../../shared/directives/substring-highlight.directive';
import { ColorForFieldPipe } from '../art-history-fields.pipe';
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
export class SchoolsComponent implements OnInit {
  panelIsOpen: boolean[] = [true];
  numYears: number;
  overlayRef: OverlayRef;
  /** Schools shown per country before "Show all" */
  readonly initialSchoolCount = 40;
  private expandedCountries = signal<ReadonlySet<string>>(new Set());

  constructor(public dataService: SchoolsDataService) {}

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

  ngOnInit(): void {
    this.dataService.dataBySchool$.pipe(take(1)).subscribe(() => {
      this.numYears = this.dataService.yearRange.length;
    });
  }
}
