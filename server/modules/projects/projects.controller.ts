import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
  DashboardOverview,
  DocSlotRecord,
  IssueRecord,
  PageResult,
  PlanRecord,
  ProgressLogRecord,
  ProjectDetail,
  ProjectRecord,
  ProjectRevisionRecord,
  RequirementRecord,
} from '@shared/api.interface';
import { ProjectsService } from './projects.service';
import type { ProjectActor } from './projects.service';
import {
  CreateIssueDto,
  CreatePlanDto,
  CreateProgressDto,
  CreateProjectDto,
  CreateRequirementDto,
  CreateRevisionDto,
  DashboardQueryDto,
  ImportProjectDto,
  PlanListQueryDto,
  ProjectListQueryDto,
  RequirementListQueryDto,
  UpdateDocSlotDto,
  UpdateIssueDto,
  UpdatePlanDto,
  UpdateProjectDto,
  UpdateStageDto,
} from './projects.dto';

@Controller('api/projects')
@UseGuards(AppAuthGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // ---------- 项目列表 ----------

  @Get()
  async listProjects(@Query() query: ProjectListQueryDto): Promise<PageResult<ProjectRecord>> {
    return this.projectsService.listProjects(query);
  }

  // ---------- 研发驾驶舱（静态路由，必须在 :id 之前） ----------

  @Get('overview')
  async overview(@Query() query: DashboardQueryDto): Promise<DashboardOverview> {
    return this.projectsService.overview(query);
  }

  // ---------- 在研项目导入 ----------

  @Post('import')
  async importProject(@Req() req: Request, @Body() dto: ImportProjectDto): Promise<ProjectDetail> {
    const actor = this.actorOf(req);
    return this.projectsService.importProject(
      {
        ...dto,
        ownerId: dto.ownerId ?? actor.userId,
        ownerName: dto.ownerId ? dto.ownerName ?? null : actor.userName,
      },
      actor,
    );
  }

  // ---------- 需求登记 ----------

  @Get('requirements')
  async listRequirements(@Query() query: RequirementListQueryDto): Promise<PageResult<RequirementRecord>> {
    return this.projectsService.listRequirements(query);
  }

  @Post('requirements')
  async createRequirement(
    @Req() req: Request,
    @Body() dto: CreateRequirementDto,
  ): Promise<RequirementRecord> {
    return this.projectsService.createRequirement(dto, this.actorOf(req));
  }

  // ---------- 年度计划 ----------

  @Get('plans')
  async listPlans(@Query() query: PlanListQueryDto): Promise<PageResult<PlanRecord>> {
    return this.projectsService.listPlans(query);
  }

  @Post('plans')
  async createPlan(@Req() req: Request, @Body() dto: CreatePlanDto): Promise<PlanRecord> {
    return this.projectsService.createPlan(dto, this.actorOf(req));
  }

  @Patch('plans/:id')
  async updatePlan(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePlanDto,
  ): Promise<PlanRecord> {
    return this.projectsService.updatePlan(id, dto, this.actorOf(req));
  }

  // ---------- 资料清单 / 问题（静态前缀，避免与 :id 冲突） ----------

  @Patch('doc-slots/:slotId')
  async updateDocSlot(
    @Req() req: Request,
    @Param('slotId', new ParseUUIDPipe()) slotId: string,
    @Body() dto: UpdateDocSlotDto,
  ): Promise<DocSlotRecord> {
    return this.projectsService.updateDocSlot(slotId, dto, this.actorOf(req));
  }

  @Patch('issues/:issueId')
  async updateIssue(
    @Req() req: Request,
    @Param('issueId', new ParseUUIDPipe()) issueId: string,
    @Body() dto: UpdateIssueDto,
  ): Promise<IssueRecord> {
    return this.projectsService.updateIssue(issueId, dto, this.actorOf(req));
  }

  // ---------- 新立项 ----------

  @Post()
  async createProject(@Req() req: Request, @Body() dto: CreateProjectDto): Promise<ProjectDetail> {
    const actor = this.actorOf(req);
    return this.projectsService.createProject(
      {
        ...dto,
        ownerId: dto.ownerId ?? actor.userId,
        ownerName: dto.ownerId ? dto.ownerName ?? null : actor.userName,
      },
      actor,
    );
  }

  // ---------- 项目详情 ----------

  @Get(':id')
  async getProject(@Param('id', new ParseUUIDPipe()) id: string): Promise<ProjectDetail> {
    return this.projectsService.getProject(id);
  }

  @Patch(':id')
  async updateProject(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<ProjectDetail> {
    return this.projectsService.updateProject(id, dto, this.actorOf(req));
  }

  @Post(':id/stage')
  async updateStage(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateStageDto,
  ): Promise<ProjectDetail> {
    return this.projectsService.updateStage(id, dto, this.actorOf(req));
  }

  // ---------- 资料清单 ----------

  @Get(':id/doc-slots')
  async listDocSlots(@Param('id', new ParseUUIDPipe()) id: string): Promise<DocSlotRecord[]> {
    return this.projectsService.listDocSlots(id);
  }

  // ---------- 修订记录 ----------

  @Get(':id/revisions')
  async listRevisions(@Param('id', new ParseUUIDPipe()) id: string): Promise<ProjectRevisionRecord[]> {
    return this.projectsService.listRevisions(id);
  }

  @Post(':id/revisions')
  async createRevision(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateRevisionDto,
  ): Promise<ProjectRevisionRecord> {
    return this.projectsService.createRevision(id, dto, this.actorOf(req));
  }

  // ---------- 进度记录 ----------

  @Get(':id/progress')
  async listProgress(@Param('id', new ParseUUIDPipe()) id: string): Promise<ProgressLogRecord[]> {
    return this.projectsService.listProgress(id);
  }

  @Post(':id/progress')
  async createProgress(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateProgressDto,
  ): Promise<ProgressLogRecord> {
    return this.projectsService.createProgress(id, dto, this.actorOf(req));
  }

  // ---------- 问题记录 ----------

  @Get(':id/issues')
  async listIssues(@Param('id', new ParseUUIDPipe()) id: string): Promise<IssueRecord[]> {
    return this.projectsService.listIssues(id);
  }

  @Post(':id/issues')
  async createIssue(
    @Req() req: Request,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateIssueDto,
  ): Promise<IssueRecord> {
    return this.projectsService.createIssue(id, dto, this.actorOf(req));
  }

  private actorOf(req: Request): ProjectActor {
    const user = readAppUser(req);
    return { userId: user?.id ?? null, userName: user?.displayName ?? null };
  }
}
