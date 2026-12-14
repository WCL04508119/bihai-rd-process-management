/* 验证 / 标准 / 中试 / 检测 / 试用 / 附件 —— HTTP 入口 */

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AppAuthGuard } from '@server/modules/appauth/app-auth.guard';
import { readAppUser } from '@server/modules/appauth/appauth.types';
import type {
  ApplicationRecord,
  FileRecord,
  InspectionRecord,
  PageResult,
  PilotRecord,
  StandardRecord,
  ValidationRecord,
} from '@shared/api.interface';
import { QualityService, type Actor } from './quality.service';
import {
  ApplicationListQueryDto,
  BatchFileUpdateDto,
  CreateApplicationDto,
  CreateFileDto,
  CreateInspectionDto,
  CreatePilotDto,
  CreateStandardDto,
  CreateValidationDto,
  FileListQueryDto,
  InspectionListQueryDto,
  PilotListQueryDto,
  StandardListQueryDto,
  UpdateApplicationDto,
  UpdateFileDto,
  UpdateInspectionDto,
  UpdatePilotDto,
  UpdateStandardDto,
  UpdateValidationDto,
  ValidationListQueryDto,
} from './quality.dto';

@Controller('api/quality')
@UseGuards(AppAuthGuard)
export class QualityController {
  constructor(private readonly qualityService: QualityService) {}

  // ============================== 内部验证 ==============================

  @Get('validations')
  listValidations(
    @Query() query: ValidationListQueryDto,
  ): Promise<PageResult<ValidationRecord>> {
    return this.qualityService.listValidations(query);
  }

  @Post('validations')
  createValidation(
    @Req() req: Request,
    @Body() dto: CreateValidationDto,
  ): Promise<ValidationRecord> {
    return this.qualityService.createValidation(dto, this.actor(req));
  }

  @Patch('validations/:id')
  updateValidation(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateValidationDto,
  ): Promise<ValidationRecord> {
    return this.qualityService.updateValidation(id, dto, this.actor(req));
  }

  // ============================== 标准资料库 ==============================

  @Get('standards')
  listStandards(@Query() query: StandardListQueryDto): Promise<PageResult<StandardRecord>> {
    return this.qualityService.listStandards(query);
  }

  @Post('standards')
  createStandard(
    @Req() req: Request,
    @Body() dto: CreateStandardDto,
  ): Promise<StandardRecord> {
    return this.qualityService.createStandard(dto, this.actor(req));
  }

  @Patch('standards/:id')
  updateStandard(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateStandardDto,
  ): Promise<StandardRecord> {
    return this.qualityService.updateStandard(id, dto, this.actor(req));
  }

  // ============================== 中试 ==============================

  @Get('pilots')
  listPilots(@Query() query: PilotListQueryDto): Promise<PageResult<PilotRecord>> {
    return this.qualityService.listPilots(query);
  }

  @Post('pilots')
  createPilot(@Req() req: Request, @Body() dto: CreatePilotDto): Promise<PilotRecord> {
    return this.qualityService.createPilot(dto, this.actor(req));
  }

  @Patch('pilots/:id')
  updatePilot(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdatePilotDto,
  ): Promise<PilotRecord> {
    return this.qualityService.updatePilot(id, dto, this.actor(req));
  }

  // ============================== 第三方检测 ==============================

  @Get('inspections')
  listInspections(
    @Query() query: InspectionListQueryDto,
  ): Promise<PageResult<InspectionRecord>> {
    return this.qualityService.listInspections(query);
  }

  @Post('inspections')
  createInspection(
    @Req() req: Request,
    @Body() dto: CreateInspectionDto,
  ): Promise<InspectionRecord> {
    return this.qualityService.createInspection(dto, this.actor(req));
  }

  @Patch('inspections/:id')
  updateInspection(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateInspectionDto,
  ): Promise<InspectionRecord> {
    return this.qualityService.updateInspection(id, dto, this.actor(req));
  }

  // ============================== 客户试用 / 应用 ==============================

  @Get('applications')
  listApplications(
    @Query() query: ApplicationListQueryDto,
  ): Promise<PageResult<ApplicationRecord>> {
    return this.qualityService.listApplications(query);
  }

  @Post('applications')
  createApplication(
    @Req() req: Request,
    @Body() dto: CreateApplicationDto,
  ): Promise<ApplicationRecord> {
    return this.qualityService.createApplication(dto, this.actor(req));
  }

  @Patch('applications/:id')
  updateApplication(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateApplicationDto,
  ): Promise<ApplicationRecord> {
    return this.qualityService.updateApplication(id, dto, this.actor(req));
  }

  // ============================== 附件 ==============================

  @Get('files')
  listFiles(@Query() query: FileListQueryDto): Promise<PageResult<FileRecord>> {
    return this.qualityService.listFiles(query);
  }

  // 静态路由必须声明在 :id 之前
  @Post('files/batch')
  batchUpdateFiles(
    @Req() req: Request,
    @Body() dto: BatchFileUpdateDto,
  ): Promise<FileRecord[]> {
    return this.qualityService.batchUpdateFiles(dto, this.actor(req));
  }

  @Post('files')
  createFile(@Req() req: Request, @Body() dto: CreateFileDto): Promise<FileRecord> {
    return this.qualityService.createFile(dto, this.actor(req));
  }

  @Patch('files/:id')
  updateFile(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateFileDto,
  ): Promise<FileRecord> {
    return this.qualityService.updateFile(id, dto, this.actor(req));
  }

  @Delete('files/:id')
  deleteFile(
    @Req() req: Request,
    @Param('id') id: string,
  ): Promise<{ success: boolean }> {
    return this.qualityService.deleteFile(id, this.actor(req));
  }

  private actor(req: Request): Actor {
    const user = readAppUser(req);
    return { id: user?.id ?? '', name: user?.displayName ?? null };
  }
}
