import { Injectable, BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { RawExcelRow } from '../entities/report.entity';

@Injectable()
export class ExcelParserService {
  parse(fileBuffer: Buffer): RawExcelRow[] {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('El archivo está vacío o corrupto');
    }

    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new BadRequestException('El archivo no contiene hojas válidas');
    }

    const worksheet = workbook.Sheets[sheetName];

    const rawData: Record<string, unknown>[] = XLSX.utils.sheet_to_json(
      worksheet,
      {
        defval: null,
        raw: false,
      },
    );

    if (!rawData.length) {
      throw new BadRequestException('El Excel no contiene datos');
    }

    const firstRow = rawData[0];
    const headers = Object.keys(firstRow).map((h) => h.toLowerCase().trim());

    const keys = this.resolveKeys(headers);

    const rows: RawExcelRow[] = [];

    for (const row of rawData) {
      const normalizedRow = Object.keys(row).reduce<Record<string, unknown>>(
        (acc, key) => {
          acc[key.toLowerCase().trim()] = row[key];
          return acc;
        },
        {},
      );

      const parsedRow = new RawExcelRow({
        period: this.toSafeString(normalizedRow[keys.period], ''),

        type: this.toSafeString(normalizedRow[keys.type], ''),
        amount: this.toSafeNumber(normalizedRow[keys.amount]),
        label: this.toSafeString(normalizedRow[keys.label], ''),
      });

      if (!parsedRow.period || !parsedRow.type) continue;
      if (parsedRow.amount === 0) continue;

      rows.push(parsedRow);
    }

    if (!rows.length) {
      throw new BadRequestException('El archivo no contiene filas válidas');
    }

    return rows;
  }

  private resolveKeys(headers: string[]) {
    const findKey = (aliases: string[]) =>
      headers.find((h) => aliases.some((a) => h.includes(a)));

    const period = findKey(['period', 'periodo']);
    const type = findKey(['type', 'tipo']);
    const amount = findKey(['amount', 'monto', 'importe']);
    const label = findKey(['detalle', 'concept', 'label']);

    if (!period || !type || !amount) {
      throw new BadRequestException(
        'El archivo debe contener columnas de periodo, tipo y monto',
      );
    }

    return {
      period,
      type,
      amount,
      label: label ?? '',
    };
  }

  private toSafeString(value: unknown, fallback: string): string {
    return typeof value === 'string' && value.trim() !== ''
      ? value.trim()
      : fallback;
  }

  private toSafeNumber(value: unknown): number {
    if (typeof value === 'number') return value;

    if (typeof value === 'string') {
      const cleaned = value.replace(/\./g, '').replace(',', '.');
      const parsed = Number(cleaned);
      return isNaN(parsed) ? 0 : parsed;
    }

    return 0;
  }
}
