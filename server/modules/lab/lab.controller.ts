import {
  Body,
  Controller,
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
  ExperimentDiff,
  ExperimentRecord,
  ExperimentRevisionRecord,
  MaterialRecord,
  PageResult,
  SampleDetail,
  SampleEventRecord,
  SampleRecord,
  SolutionRecord,
  TemplateRecord,
  TrendResult,
} from '@shared/api.interface';
import {
  CreateExperimentDto,
  CreateMaterialDto,
  CreateSampleDto,
  CreateSampleEventDto,
  CreateSolutionDto,
  CreateTemplateDto,
  ExperimentDiffQueryDto,
  ExperimentListQueryDto,
  ExperimentTrendQueryDto,
  MaterialListQueryDto,
  SampleListQueryDto,
  SolutionListQueryDto,
  TemplateListQueryDto,
  UpdateExperimentDto,
  UpdateSolutionDto,
  UpdateTemplateDto,
} from './lab.dto';
import { LabService } from './lab.service';
import type { LabActor } from './lab.service';

@Controller('api/lab')
@UseGuards(AppAuthGuard)
export class LabController {
  constructor(private readonly labService: LabService) {}

  // ============================== 实验 ==============================

  @Get('experiments')
  async listExperiments(
    @Query() query: ExperimentListQueryDto,
  ): Promise<PageResult<ExperimentRecord>> {
    return this.labService.listExperiments(query);
  }

  // 静态路由必须声明在 experiments/:id 之前
  @Get('experiments/trend')
  async getTrend(
    @Query() query: ExperimentTrendQueryDto,
  ): Promise<TrendResult> {
    return this.labService.getTrend(query);
  }

  @Get('experiments/:id')
  async getExperiment(@Param('id') id: string): Promise<ExperimentRecord> {
    return this.labService.getExperiment(id);
  }

  @Post('experiments')
  async createExperiment(
    @Req() req: Request,
    @Body() dto: CreateExperimentDto,
  ): Promise<ExperimentRecord> {
    return this.labService.createExperiment(dto, this.actorOf(req));
  }

  @Patch('experiments/:id')
  async updateExperiment(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateExperimentDto,
  ): Promise<ExperimentRecord> {
    return this.labService.updateExperiment(id, dto, this.actorOf(req));
  }

  @Post('experiments/:id/submit')
  async submitExperiment(
    @Req() req: Request,
    @Param('id') id: string,
  ): Promise<ExperimentRecord> {
    return this.labService.submitExperiment(id, this.actorOf(req));
  }

  @Get('experiments/:id/revisions')
  async listRevisions(
    @Param('id') id: string,
  ): Promise<ExperimentRevisionRecord[]> {
    return this.labService.listRevisions(id);
  }

  @Get('experiments/:id/diff')
  async diffExperiments(
    @Param('id') id: string,
    @Query() query: ExperimentDiffQueryDto,
  ): Promise<ExperimentDiff> {
    return this.labService.diffExperiments(id, query.againstId);
  }

  // ============================== 模板 ==============================

  @Get('templates')
  async listTemplates(
    @Query() query: TemplateListQueryDto,
  ): Promise<TemplateRecord[]> {
    return this.labService.listTemplates(query);
  }

  @Post('templates')
  async createTemplate(
    @Req() req: Request,
    @Body() dto: CreateTemplateDto,
  ): Promise<TemplateRecord> {
    return this.labService.createTemplate(dto, this.actorOf(req));
  }

  @Patch('templates/:id')
  async updateTemplate(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateTemplateDto,
  ): Promise<TemplateRecord> {
    return this.labService.updateTemplate(id, dto, this.actorOf(req));
  }

  // ============================== 技术方案 ==============================

  @Get('solutions')
  async listSolutions(
    @Query() query: SolutionListQueryDto,
  ): Promise<PageResult<SolutionRecord>> {
    return this.labService.listSolutions(query);
  }

  @Post('solutions')
  async createSolution(
    @Req() req: Request,
    @Body() dto: CreateSolutionDto,
  ): Promise<SolutionRecord> {
    return this.labService.createSolution(dto, this.actorOf(req));
  }

  @Patch('solutions/:id')
  async updateSolution(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateSolutionDto,
  ): Promise<SolutionRecord> {
    return this.labService.updateSolution(id, dto, this.actorOf(req));
  }

  // ============================== 材料 ==============================

  @Get('materials')
  async listMaterials(
    @Query() query: MaterialListQueryDto,
  ): Promise<PageResult<MaterialRecord>> {
    return this.labService.listMaterials(query);
  }

  @Post('materials')
  async createMaterial(
    @Req() req: Request,
    @Body() dto: CreateMaterialDto,
  ): Promise<MaterialRecord> {
    return this.labService.createMaterial(dto, this.actorOf(req));
  }

  // ============================== 样品 ==============================

  @Get('samples')
  async listSamples(
    @Query() query: SampleListQueryDto,
  ): Promise<PageResult<SampleRecord>> {
    return this.labService.listSamples(query);
  }

  @Get('samples/:id')
  async getSampleDetail(@Param('id') id: string): Promise<SampleDetail> {
    return this.labService.getSampleDetail(id);
  }

  @Post('samples')
  async createSample(
    @Req() req: Request,
    @Body() dto: CreateSampleDto,
  ): Promise<SampleRecord> {
    return this.labService.createSample(dto, this.actorOf(req));
  }

  @Post('samples/:id/events')
  async createSampleEvent(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: CreateSampleEventDto,
  ): Promise<SampleEventRecord> {
    return this.labService.createSampleEvent(id, dto, this.actorOf(req));
  }

  private actorOf(req: Request): LabActor {
    const user = readAppUser(req);
    return {
      userId: user?.id ?? null,
      userName: user?.displayName ?? null,
    };
  }
}
