import { Pipe, type PipeTransform } from '@angular/core';
import { format } from 'd3';
import { StackedAreaTooltipDatum } from '../../../../shared/components/viz/stacked-area/stacked-area.component';
import { JobDatum } from '../../art-history-data.model';
import { artHistoryFormatSpecifications } from '../../art-history-jobs.constants';

@Pipe({
  name: 'appGetTotalFromData',
})
export class GetTotalFromDataPipe implements PipeTransform {
  transform(value: unknown, valueAccessor: 'count' | 'percent'): unknown {
    if (!value['data']) {
      return value;
    }
    const total = (
      value['data'] as StackedAreaTooltipDatum<JobDatum, string>[]
    ).reduce((acc, curr) => acc + curr.datum[valueAccessor], 0);
    // Same format as the per-field values, so fractional totals (common when
    // the chart shows a single field) aren't rounded away.
    return format(artHistoryFormatSpecifications.summary.chart.value.count)(
      total
    );
  }
}
