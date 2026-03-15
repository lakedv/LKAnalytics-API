import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Get,
  Param,
  NotFoundException,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ReportService } from '../services/report.service';
import { GetReportByPeriodDto } from '../dtos/get-report-by-period.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { UploadResponseDto } from '../dtos/upload-response.dto';

@ApiTags('Report')
@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @ApiOperation({ summary: 'Salud del Servidor.' })
  @Get('health')
  healthCheck() {
    return {
      status: 'OK',
      message: 'Server Running correctly',
      timestamp: new Date().toISOString(),
    };
  }

  @ApiOperation({ summary: 'Obtiene todos los reportes importados.' })
  @Get()
  async getAllReports() {
    return this.reportService.getAllReports();
  }

  @ApiOperation({ summary: 'Obtiene un reporte por periodo especifico.' })
  @Get(':period')
  async getReportByPeriod(@Param() params: GetReportByPeriodDto) {
    const { period } = params;

    const report = await this.reportService.getReportByPeriod(period);

    if (!report) {
      throw new NotFoundException(
        `No se encontro informacion para el periodo ${period}`,
      );
    }

    return report;
  }

  @ApiOperation({ summary: 'Subir archivo Excel y generar reporte' })
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new MaxFileSizeValidator({
            maxSize: 5 * 1024 * 1024,
            message: 'El archivo no puede superar los 5MB',
          }),
          new FileTypeValidator({
            fileType:
              /^(application\/vnd.openxmlformats-officedocument.spreadsheetml.sheet|application\/vnd.ms-excel)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ): Promise<UploadResponseDto> {
    if (!file.originalname.match(/\.(xls|xlsx)$/i)) {
      throw new BadRequestException(
        'La extension del archivo debe ser .xls o .xlsx',
      );
    }

    const { report, warnings } = await this.reportService.processExcel(file);

    return new UploadResponseDto(report, warnings);
  }
}
