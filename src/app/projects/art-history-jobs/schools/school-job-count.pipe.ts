import { Pipe, PipeTransform } from '@angular/core';
import { JobsBySchool } from '../art-history-data.model';

/**
 * Total jobs for a school across all years, after filters. Each job counts
 * once, even when it is listed under more than one field (the same count the
 * "Most jobs" sort uses).
 */
@Pipe({ name: 'appSchoolJobCount' })
export class SchoolJobCountPipe implements PipeTransform {
  transform(school: JobsBySchool): number {
    return school.jobsByYear.reduce((acc, year) => acc + year.jobs.length, 0);
  }
}
