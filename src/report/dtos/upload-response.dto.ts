import { FinalReport } from '../entities/report.entity';
import { ExcelWarning } from '../interfaces/excel-warning.interface';

export class UploadResponseDto {
  report: FinalReport;
  warnings: ExcelWarning[];

  constructor(report: FinalReport, warnings: ExcelWarning[]) {
    this.report = report;
    this.warnings = warnings;
  }
}
