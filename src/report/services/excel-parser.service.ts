import { Injectable, BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { RawExcelRow } from '../entities/report.entity';
import { ExcelWarning } from '../interfaces/excel-warning.interface';

@Injectable()
export class ExcelParserService {
  parse(fileBuffer: Buffer): { rows: RawExcelRow[]; warnings: ExcelWarning[] } {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('El archivo está vacío o corrupto');
    }

    const workbook = XLSX.read(fileBuffer, {
      type: 'buffer',
      cellFormula: true,
    });

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: null,
      raw: false,
    });

    if (!rows.length) {
      throw new BadRequestException('El Excel no contiene datos');
    }

    const resultados: RawExcelRow[] = [];
    const warnings: ExcelWarning[] = [];

    let categorias: string[] = [];
    let currentPeriod = '';
    let headerRowIndex = -1;

    const categoryStartIndex = 2;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      if (!row) continue;

      const normalizedRow = row.map((c) =>
        this.normalizeText(this.toSafeString(c)),
      );

      const hasPeriod = normalizedRow.some((c) => c.includes('PERIOD'));
      const hasConcept = normalizedRow.some((c) => c.includes('CONCEPT'));

      if (hasPeriod && hasConcept) {
        headerRowIndex = i;
        break;
      }
    }

    if (headerRowIndex === -1) {
      throw new BadRequestException(
        'No se encontró la fila de encabezado (Period / Concept)',
      );
    }

    const headerRow = rows[headerRowIndex];

    categorias = headerRow
      .slice(categoryStartIndex)
      .map((c) => this.toSafeString(c))
      .filter((c) => c !== '');

    if (categorias.length === 0) {
      throw new BadRequestException(
        'No se detectaron columnas de categorías en el Excel',
      );
    }

    for (let i = headerRowIndex + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row) continue;

      const col0 = this.toSafeString(row[0]);
      const col1 = this.toSafeString(row[1]);

      if (col0) {
        currentPeriod = col0;
      }

      if (!currentPeriod) continue;
      if (!col1) continue;

      if (this.isSubtotalLabel(col1)) {
        for (
          let col = categoryStartIndex;
          col < categoryStartIndex + categorias.length;
          col++
        ) {
          const categoria = categorias[col - categoryStartIndex];

          const subtotalExcel = this.toSafeNumber(row[col]);

          const sumaCalculada = resultados
            .filter((r) => r.period === currentPeriod && r.label === categoria)
            .reduce((acc, r) => Number((acc + r.amount).toFixed(2)), 0);

          const diferencia = Number((subtotalExcel - sumaCalculada).toFixed(2));

          const cellAddress = XLSX.utils.encode_cell({ r: i, c: col });
          const cell = worksheet[cellAddress] as XLSX.CellObject | undefined;

          if (cell?.f) {
            warnings.push({
              type: 'FORMULA_DETECTED',
              period: currentPeriod,
              category: categoria,
              formula: String(cell.f),
            });

            const formulaCells = String(cell.f).match(/[A-Z]+\d+/g) || [];

            if (formulaCells.length <= 2) {
              warnings.push({
                type: 'FORMULA_SUSPECTED_RANGE',
                period: currentPeriod,
                category: categoria,
                formula: String(cell.f),
              });
            }
          }

          if (Math.abs(diferencia) > 1) {
            warnings.push({
              type: 'TOTAL_MISMATCH',
              period: currentPeriod,
              category: categoria,
              subtotalExcel,
              subtotalCalculated: sumaCalculada,
              difference: diferencia,
            });
          }
        }

        continue;
      }

      const tipo = col1;

      for (
        let col = categoryStartIndex;
        col < categoryStartIndex + categorias.length;
        col++
      ) {
        const categoria = categorias[col - categoryStartIndex];
        const monto = this.toSafeNumber(row[col]);

        if (monto === 0) continue;

        resultados.push(
          new RawExcelRow({
            period: currentPeriod,
            type: tipo,
            label: categoria,
            amount: monto,
            isSubtotal: false,
          }),
        );
      }
    }

    if (!resultados.length) {
      throw new BadRequestException(
        'El Excel no contiene filas válidas para procesar',
      );
    }

    return {
      rows: resultados,
      warnings,
    };
  }

  private normalizeText(text: string): string {
    return text.toUpperCase().trim().replace(/\s+/g, ' ');
  }

  private toSafeString(value: unknown): string {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number') return String(value);
    return '';
  }

  private toSafeNumber(value: unknown): number {
    if (typeof value === 'number') return value;

    if (typeof value === 'string') {
      const v = value.trim();

      if (v === '-' || v === '') return 0;

      const cleaned = v.replace(/,/g, '');
      const parsed = Number(cleaned);

      return isNaN(parsed) ? 0 : parsed;
    }

    return 0;
  }

  private isSubtotalLabel(label: string): boolean {
    const normalized = this.normalizeText(label);

    const subtotalKeywords = ['TOTAL', 'SUBTOTAL', 'SUMA', 'TOTAL GENERAL'];

    return subtotalKeywords.some((keyword) => normalized.includes(keyword));
  }
}
