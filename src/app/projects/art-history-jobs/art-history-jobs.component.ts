import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  HostBinding,
  inject,
  NgZone,
  OnInit,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, fromEvent } from 'rxjs';
import { projectNavbarHeight } from 'src/app/core/constants/dom.constants';
import { MessageService } from 'src/app/shared/components/messages/message.service';
import { OverlayService } from '../../shared/components/overlay/overlay.service';
import { SvgIconComponent } from '../../shared/components/svg-icon/svg-icon.component';
import { ArtHistoryDataService } from './art-history-data.service';
import { currentDataYears, lastScrapeDate } from './art-history-jobs.constants';
import { DataAcquisitionComponent } from './data-acquisition/data-acquisition.component';
import { ExploreDataService } from './explore/explore-data.service';
import { ExploreComponent } from './explore/explore.component';
import { SchoolsDataService } from './schools/schools-data.service';
import { SchoolsComponent } from './schools/schools.component';
import { SummaryComponent } from './summary/summary.component';

enum ArtHistorySection {
  intro = 'intro',
  summary = 'summary',
  jobCharacteristics = 'jobCharacteristics',
  schools = 'schools',
  methods = 'methods',
}

@Component({
  selector: 'app-art-history-jobs',
  imports: [
    CommonModule,
    SummaryComponent,
    ExploreComponent,
    SchoolsComponent,
    DataAcquisitionComponent,
    SvgIconComponent,
  ],
  templateUrl: './art-history-jobs.component.html',
  styleUrls: ['./art-history-jobs.component.scss'],
  providers: [ExploreDataService, MessageService, OverlayService],
})
export class ArtHistoryJobsComponent implements OnInit, AfterViewInit {
  @ViewChild('title') title: ElementRef<HTMLElement>;
  // Tells the navbar to show its title (see styles/project-theme.scss)
  @HostBinding('class.title-is-hidden') titleIsHidden = false;
  @ViewChild('intro') intro: ElementRef;
  @ViewChild('summary', { read: ElementRef }) summary: ElementRef;
  @ViewChild('jobCharacteristics', { read: ElementRef })
  jobCharacteristics: ElementRef;
  @ViewChild('schools', { read: ElementRef }) schools: ElementRef;
  @ViewChild('methods', { read: ElementRef }) methods: ElementRef;
  dataYears = currentDataYears;
  // The most recent year is the job cycle still in progress
  lastCompleteYear = currentDataYears[1] - 1;
  lastScrapeDate = lastScrapeDate;
  currentSectionName = new BehaviorSubject<keyof typeof ArtHistorySection>(
    'intro'
  );
  currentSectionName$ = this.currentSectionName.asObservable();
  private destroyRef = inject(DestroyRef);
  private zone = inject(NgZone);
  sections: { name: keyof typeof ArtHistorySection; el: HTMLElement }[] = [];
  sectionNames = Object.keys(ArtHistorySection);

  constructor(
    public mainDataService: ArtHistoryDataService,
    public exploreDataService: ExploreDataService,
    private schoolsDataService: SchoolsDataService
  ) {}

  ngOnInit(): void {
    this.mainDataService.init().then(() => {
      this.exploreDataService.init();
    });
    this.schoolsDataService.init();
  }

  ngAfterViewInit(): void {
    this.sections = Object.keys(ArtHistorySection).map((section) => {
      return {
        name: section as keyof typeof ArtHistorySection,
        el: this[section].nativeElement,
      };
    });
    this.setScrollListener();
    this.setTitleObserver();
  }

  private setTitleObserver(): void {
    const observer = new IntersectionObserver(
      ([entry]) =>
        this.zone.run(() => (this.titleIsHidden = !entry.isIntersecting)),
      { rootMargin: `-${projectNavbarHeight}px 0px 0px 0px` }
    );
    observer.observe(this.title.nativeElement);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  setScrollListener(): void {
    fromEvent(window, 'scrollend')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.setActiveSection();
      });
  }

  setActiveSection(): void {
    this.currentSectionName.next(this.findActiveSection());
  }

  private findActiveSection(): keyof typeof ArtHistorySection | null {
    const scrollPosition = window.scrollY;
    for (let i = this.sections.length - 1; i >= 0; i--) {
      const heading = this.sections[i];
      if (heading.el.offsetTop <= scrollPosition + projectNavbarHeight + 20) {
        return heading.name;
      }
    }
    return this.sections[0].name || null;
  }

  jumpToNext(): void {
    const currentSectionIndex = this.sections.findIndex(
      (x) => x.name === this.currentSectionName.value
    );
    const nextSection = this.sections[currentSectionIndex + 1];
    // handle fast clicking
    if (nextSection) {
      this.scrollTo(nextSection.name);
    }
  }

  jumpToPrevious(): void {
    const currentSectionIndex = this.sections.findIndex(
      (x) => x.name === this.currentSectionName.value
    );
    const previousSection = this.sections[currentSectionIndex - 1];
    // handle fast clicking
    if (previousSection) {
      this.scrollTo(previousSection.name);
    }
  }

  scrollTo(section: keyof typeof ArtHistorySection): void {
    const sectionOffsetTop = this.sections.find((x) => x.name === section).el
      .offsetTop;
    const offsetTop = sectionOffsetTop - projectNavbarHeight - 16; // leave space above the section's rule
    window.scrollTo({ behavior: 'smooth', top: offsetTop });
    this.currentSectionName.next(section);
  }
}
