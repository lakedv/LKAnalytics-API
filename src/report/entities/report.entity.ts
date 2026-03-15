export class RawExcelRow {
  period: string;
  type: string;
  amount: number;
  label: string;
  isSubtotal?: boolean;

  constructor(partial: Partial<RawExcelRow>) {
    Object.assign(this, partial);
  }
}

export class ReportRecord {
  label: string;
  amount: number;

  constructor(partial: Partial<ReportRecord>) {
    Object.assign(this, partial);
  }
}

export class ReportByType {
  total: number;
  records: ReportRecord[];

  constructor(partial: Partial<ReportByType>) {
    Object.assign(this, partial);
  }
}

export class ReportByPeriod {
  period: string;
  types: Record<string, ReportByType>;

  constructor(partial: Partial<ReportByPeriod>) {
    Object.assign(this, partial);
  }
}

export class FinalReport {
  periods: string[];
  types: string[];
  data: Record<string, Record<string, ReportByType>>;

  constructor(partial: Partial<FinalReport>) {
    Object.assign(this, partial);
  }
}
