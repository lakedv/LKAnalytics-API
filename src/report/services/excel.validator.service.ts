import { Injectable } from '@nestjs/common';
import { RawExcelRow } from '../entities/report.entity';
import { ExcelWarning } from '../interfaces/excel-warning.interface';

@Injectable()
export class ExcelValidatorService {
  validate(rows: RawExcelRow[]): ExcelWarning[] {
    const warnings: ExcelWarning[] = [];

    const grouped: Record<string, Record<string, RawExcelRow[]>> = {};

    for (const row of rows) {
      if (!grouped[row.period]) {
        grouped[row.period] = {};
      }

      if (!grouped[row.period][row.type]) {
        grouped[row.period][row.type] = [];
      }

      grouped[row.period][row.type].push(row);
    }

    for (const period of Object.keys(grouped)) {
      const types = grouped[period];

      for (const category of Object.keys(types)) {
        const records = types[category];

        const subtotalExcel = records
          .filter((r) => r.isSubtotal)
          .reduce((acc, r) => acc + r.amount, 0);

        const subtotalCalculated = records
          .filter((r) => !r.isSubtotal)
          .reduce((acc, r) => acc + r.amount, 0);

        const difference = subtotalCalculated - subtotalExcel;

        const tolerance = 1;

        if (Math.abs(difference) > tolerance) {
          warnings.push({
            type: 'TOTAL_MISMATCH',
            period,
            category,
            subtotalExcel,
            subtotalCalculated,
            difference,
          });
        }
      }
    }

    return warnings;
  }
}
