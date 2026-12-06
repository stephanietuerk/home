import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { ArtHistoryDataService } from '../art-history-data.service';
import { ArtHistorySummaryService } from './art-history-summary-sort.service';

describe('ArtHistorySummaryService', () => {
  let service: ArtHistorySummaryService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ArtHistorySummaryService,
        { provide: ArtHistoryDataService, useValue: { data$: of([]) } },
      ],
    });
    service = TestBed.inject(ArtHistorySummaryService);
  });

  const displayed = () => firstValueFrom(service.displayedFields$);
  const selected = () => firstValueFrom(service.selectedFields$);

  describe('toggleSelectedField', () => {
    it('adds and removes fields', async () => {
      service.toggleSelectedField('Asian');
      service.toggleSelectedField('Modern');
      expect(await selected()).toEqual(['Asian', 'Modern']);
      service.toggleSelectedField('Asian');
      expect(await selected()).toEqual(['Modern']);
    });

    it("clears the selection for 'All'", async () => {
      service.toggleSelectedField('Asian');
      service.toggleSelectedField('All');
      expect(await selected()).toEqual([]);
    });
  });

  describe('displayedFields$', () => {
    it('is null (all fields) with nothing selected or hovered', async () => {
      expect(await displayed()).toBeNull();
    });

    it('shows a hovered field alone when nothing is selected', async () => {
      service.setHoveredField('Asian');
      expect(await displayed()).toEqual(['Asian']);
    });

    it('previews adding a hovered field to the selection', async () => {
      service.toggleSelectedField('Modern');
      service.setHoveredField('Asian');
      expect(await displayed()).toEqual(['Modern', 'Asian']);
    });

    it('does not change when hovering a selected field', async () => {
      service.toggleSelectedField('Modern');
      service.setHoveredField('Modern');
      expect(await displayed()).toEqual(['Modern']);
    });

    it("previews all fields when 'All' is hovered", async () => {
      service.toggleSelectedField('Modern');
      service.setHoveredField('All');
      expect(await displayed()).toBeNull();
    });
  });
});
