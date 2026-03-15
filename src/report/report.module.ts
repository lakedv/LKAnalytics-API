import { Module } from '@nestjs/common';
import { ReportController } from './controllers/report.controller';
import { ReportService } from './services/report.service';
import { ExcelParserService } from './services/excel-parser.service';
import { ReportRepository } from './repositories/report.repository';
import { InMemoryReportRepository } from './repositories/in-memory-report.repository';
import { ExcelValidatorService } from './services/excel.validator.service';

@Module({
  controllers: [ReportController],
  providers: [
    ReportService,
    ExcelParserService,
    ExcelValidatorService,
    { provide: ReportRepository, useClass: InMemoryReportRepository },
  ],
})
export class ReportModule {}
