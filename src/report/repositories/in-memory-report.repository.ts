import { Injectable } from '@nestjs/common';
import { ReportRepository } from './report.repository';
import { FinalReport } from '../entities/report.entity';

@Injectable()
export class InMemoryReportRepository implements ReportRepository {
  private reports: FinalReport[] = [];

  save(report: FinalReport): Promise<void> {
    this.reports.push(report);
    return Promise.resolve();
  }

  findAll(): Promise<FinalReport[]> {
    return Promise.resolve(this.reports);
  }

  findByPeriod(period: string): Promise<FinalReport | null> {
    if (this.reports.length === 0) {
      return Promise.resolve(null);
    }

    const latestReport = this.reports[this.reports.length - 1];

    if (!latestReport.data[period]) {
      return Promise.resolve(null);
    }

    return Promise.resolve(
      new FinalReport({
        periods: [period],
        types: latestReport.types,
        data: {
          [period]: latestReport.data[period],
        },
      }),
    );
  }
}
