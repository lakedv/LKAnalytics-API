import { IsString, Matches } from 'class-validator';

export class GetReportByPeriodDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, {
    message: 'El periodo debe tener el formato YYYY-MM',
  })
  period: string;
}
