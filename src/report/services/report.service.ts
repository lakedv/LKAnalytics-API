import { Injectable, Inject } from '@nestjs/common';
import {
  RawExcelRow,
  ReportRecord,
  ReportByType,
  FinalReport,
} from '../entities/report.entity';
import { ReportRepository } from '../repositories/report.repository';
import { ExcelParserService } from './excel-parser.service';

@Injectable()
export class ReportService {
  constructor(
    @Inject(ReportRepository)
    private readonly reportRepository: ReportRepository,
    private readonly excelParserService: ExcelParserService,
  ) {}

  async generateReport(rows: RawExcelRow[]): Promise<FinalReport> {
    if (!rows || rows.length === 0) {
      return new FinalReport({
        periods: [],
        types: [],
        data: {},
      });
    }

    const periodsSet = new Set<string>();
    const typesSet = new Set<string>();

    const data: Record<string, Record<string, ReportByType>> = {};

    for (const row of rows) {
      periodsSet.add(row.period);
      typesSet.add(row.type);

      if (!data[row.period]) {
        data[row.period] = {};
      }

      if (!data[row.period][row.type]) {
        data[row.period][row.type] = new ReportByType({
          total: 0,
          records: [],
        });
      }

      const typeGroup = data[row.period][row.type];

      let record = typeGroup.records.find((r) => r.label === row.label);

      if (!record) {
        record = new ReportRecord({
          label: row.label,
          amount: 0,
        });
        typeGroup.records.push(record);
      }

      record.amount += row.amount;
      typeGroup.total += row.amount;
    }

    const finalReport = new FinalReport({
      periods: Array.from(periodsSet),
      types: Array.from(typesSet),
      data,
    });

    await this.reportRepository.save(finalReport);

    return finalReport;
  }

  async processExcel(file: Express.Multer.File): Promise<FinalReport> {
    const rows: RawExcelRow[] = this.excelParserService.parse(file.buffer);

    return this.generateReport(rows);
  }

  async getAllReports(): Promise<FinalReport[]> {
    return this.reportRepository.findAll();
  }

  async getReportByPeriod(period: string): Promise<FinalReport | null> {
    const reports = await this.reportRepository.findAll();

    if (!reports.length) return null;

    const latestReport = reports[reports.length - 1];

    if (!latestReport.data[period]) {
      return null;
    }

    return new FinalReport({
      periods: [period],
      types: latestReport.types,
      data: {
        [period]: latestReport.data[period],
      },
    });
  }
}
