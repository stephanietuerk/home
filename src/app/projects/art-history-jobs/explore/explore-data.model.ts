export type EntityCategory = 'field' | 'rank' | 'tenure';

export interface ExploreChartTitle {
  valueType: string;
  fields: string;
  tenureAndRank: string;
  disaggregation: string;
}
