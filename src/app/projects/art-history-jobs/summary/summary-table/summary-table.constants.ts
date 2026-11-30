import { format } from 'd3';
import { TableHeader } from 'src/app/shared/components/table/table.model';
import { artHistoryFormatSpecifications } from '../../art-history-jobs.constants';

export const tableHeaders: TableHeader[] = [
  {
    display: 'Field',
    align: 'left',
    id: 'field',
    type: 'string',
    sort: {
      canSort: true,
      direction: null,
      firstSort: 'asc',
    },
  },
  {
    display: 'Avg',
    align: 'right',
    id: 'avg',
    type: 'number',
    formatter: (x) =>
      format(artHistoryFormatSpecifications.summary.table.avg)(x),
    sort: {
      canSort: true,
      direction: 'desc',
      firstSort: 'desc',
    },
  },
  {
    display: '2025',
    align: 'right',
    id: 'current',
    type: 'number',
    formatter: (x) =>
      format(artHistoryFormatSpecifications.summary.table.current)(x),
    sort: {
      canSort: true,
      direction: null,
      firstSort: 'desc',
    },
  },
  {
    display: 'vs Avg',
    align: 'right',
    id: 'change',
    type: 'number',
    formatter: (x: number | null) => {
      if (x === null) return '–';
      // Avoid "+0%" / "-0%" for changes that round to zero
      if (Math.round(x * 100) === 0) return '0%';
      return format(artHistoryFormatSpecifications.summary.table.change)(x);
    },
    cellClass: (x: number | null) => {
      if (x === null || Math.round(x * 100) === 0) return null;
      return x > 0 ? 'positive' : 'negative';
    },
    sort: {
      canSort: true,
      direction: null,
      firstSort: 'desc',
    },
  },
];
