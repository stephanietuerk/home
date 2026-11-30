import { JobDatum } from '../../art-history-data.model';
import { ValueType } from '../explore-selections/explore-selections.model';

export interface ExploreSeriesDatum extends JobDatum {
  /** The unbroken run of years it's in. Each run is drawn as its own line. */
  run: number;
  /** Alone in its run, so it needs a dot to be seen */
  isLone: boolean;
}

/** A category's share over all the years shown, if its own jobs are the base */
export interface ExploreOverallShare {
  /** null if it has no jobs */
  share: number | null;
  total: number;
  /** Too few jobs for the share to mean much */
  isSmall: boolean;
}

export interface ExploreSeries {
  name: string;
  color: string;
  data: ExploreSeriesDatum[];
  endValue: number;
  /** Average across the years, or the first year's value, or overall share */
  compareValue: number;
  change: number;
  overall: ExploreOverallShare | null;
}

export interface ExplorePanelContext {
  valueType: keyof typeof ValueType;
  yDomain: [number, number];
  /** First and last years in the range, as the dates the data uses */
  xTickValues: Date[];
  endYear: number;
  compareLabel: string;
}
