import { FinalReport } from '../entities/report.entity';

export abstract class ReportRepository {
  abstract save(report: FinalReport): Promise<void>;
  abstract findAll(): Promise<FinalReport[]>;
  abstract findByPeriod(period: string): Promise<FinalReport | null>;
}
