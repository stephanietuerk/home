import { JobDatum } from '../../art-history-data.model';
import { ValueType } from '../explore-selections/explore-selections.model';

export interface ExploreSeries {
  name: string;
  color: string;
  data: JobDatum[];
  endValue: number;
  /** Average across the years, or the first year's value */
  compareValue: number;
  change: number;
}

export interface ExplorePanelContext {
  valueType: keyof typeof ValueType;
  yDomain: [number, number];
  /** First and last years in the range, as the dates the data uses */
  xTickValues: Date[];
  endYear: number;
  compareLabel: string;
}
