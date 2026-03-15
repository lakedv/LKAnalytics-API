export type ExcelWarningType =
  | 'TOTAL_MISMATCH'
  | 'FORMULA_ERROR'
  | 'FORMULA_DETECTED'
  | 'FORMULA_SUSPECTED_RANGE';

export interface ExcelWarning {
  type: ExcelWarningType;
  period: string;
  category: string;

  subtotalExcel?: number;
  subtotalCalculated?: number;
  difference?: number;

  formula?: string;
}
