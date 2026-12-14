import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AppAuthGuard } from '@server/modules/appauth/app-auth.guard';
import { readAppUser } from '@server/modules/appauth/appauth.types';
import type {
  AccessLogRecord,
  AccountEventRecord,
  AppSettings,
  ArchiveRecord,
  ArchiveSummary,
  AuditLogRecord,
  CoreDocRecord,
  KnowledgeRecord,
  PageResult,
  TransferRecord,
} from '@shared/api.interface';
import { AssetsService } from './assets.service';
import type { Actor, CoreDocDownloadResult } from './assets.service';
import {
  AccessLogQueryDto,
  ArchiveListQueryDto,
  AuditLogQueryDto,
  CoreDocListQueryDto,
  CreateAccountEventDto,
  CreateArchiveDto,
  CreateCoreDocDto,
  CreateKnowledgeDto,
  CreateTransferDto,
  KnowledgeListQueryDto,
  PageQueryDto,
  TransferListQueryDto,
  UpdateArchiveDto,
  UpdateCoreDocDto,
  UpdateKnowledgeDto,
  UpdateSettingsDto,
  UpdateTransferDto,
} from './assets.dto';

const actorOf = (req: Request): Actor => {
  const user = readAppUser(req);
  return {
    userId: user?.id ?? null,
    userName: user?.displayName ?? null,
  };
};

@Controller('api/assets')
@UseGuards(AppAuthGuard)
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  // ============================== 成果档案 ==============================

  @Get('archives')
  async listArchives(@Query() query: ArchiveListQueryDto): Promise<PageResult<ArchiveRecord>> {
    return this.assetsService.listArchives(query);
  }

  @Get('archives/summary/:projectId')
  async getArchiveSummary(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
  ): Promise<ArchiveSummary> {
    return this.assetsService.getArchiveSummary(projectId);
  }

  @Post('archives')
  async createArchive(
    @Body() dto: CreateArchiveDto,
    @Req() req: Request,
  ): Promise<ArchiveRecord> {
    return this.assetsService.createArchive(dto, actorOf(req));
  }

  @Patch('archives/:id')
  async updateArchive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateArchiveDto,
    @Req() req: Request,
  ): Promise<ArchiveRecord> {
    return this.assetsService.updateArchive(id, dto, actorOf(req));
  }

  // ============================== 核心资料 ==============================

  // 固定路径必须声明在 /:id 之前
  @Get('core-docs/access-logs')
  async listAccessLogs(@Query() query: AccessLogQueryDto): Promise<PageResult<AccessLogRecord>> {
    return this.assetsService.listAccessLogs(query);
  }

  @Get('core-docs')
  async listCoreDocs(
    @Query() query: CoreDocListQueryDto,
    @Req() req: Request,
  ): Promise<PageResult<CoreDocRecord>> {
    return this.assetsService.listCoreDocs(query, actorOf(req));
  }

  @Post('core-docs')
  async createCoreDoc(
    @Body() dto: CreateCoreDocDto,
    @Req() req: Request,
  ): Promise<CoreDocRecord> {
    return this.assetsService.createCoreDoc(dto, actorOf(req));
  }

  @Get('core-docs/:id')
  async getCoreDoc(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: Request,
  ): Promise<CoreDocRecord> {
    return this.assetsService.getCoreDoc(id, actorOf(req));
  }

  @Patch('core-docs/:id')
  async updateCoreDoc(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCoreDocDto,
    @Req() req: Request,
  ): Promise<CoreDocRecord> {
    return this.assetsService.updateCoreDoc(id, dto, actorOf(req));
  }

  @Post('core-docs/:id/download')
  async downloadCoreDoc(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: Request,
  ): Promise<CoreDocDownloadResult> {
    return this.assetsService.downloadCoreDoc(id, actorOf(req));
  }

  // ============================== 生产移交 ==============================

  @Get('transfers')
  async listTransfers(@Query() query: TransferListQueryDto): Promise<PageResult<TransferRecord>> {
    return this.assetsService.listTransfers(query);
  }

  @Post('transfers')
  async createTransfer(
    @Body() dto: CreateTransferDto,
    @Req() req: Request,
  ): Promise<TransferRecord> {
    return this.assetsService.createTransfer(dto, actorOf(req));
  }

  @Patch('transfers/:id')
  async updateTransfer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTransferDto,
    @Req() req: Request,
  ): Promise<TransferRecord> {
    return this.assetsService.updateTransfer(id, dto, actorOf(req));
  }

  // ============================== 知识资产 ==============================

  @Get('knowledge')
  async listKnowledge(@Query() query: KnowledgeListQueryDto): Promise<PageResult<KnowledgeRecord>> {
    return this.assetsService.listKnowledge(query);
  }

  @Post('knowledge')
  async createKnowledge(
    @Body() dto: CreateKnowledgeDto,
    @Req() req: Request,
  ): Promise<KnowledgeRecord> {
    return this.assetsService.createKnowledge(dto, actorOf(req));
  }

  @Patch('knowledge/:id')
  async updateKnowledge(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateKnowledgeDto,
    @Req() req: Request,
  ): Promise<KnowledgeRecord> {
    return this.assetsService.updateKnowledge(id, dto, actorOf(req));
  }

  // ============================== 操作审计 ==============================

  @Get('audit-logs')
  async listAuditLogs(@Query() query: AuditLogQueryDto): Promise<PageResult<AuditLogRecord>> {
    return this.assetsService.listAuditLogs(query);
  }

  // ============================== 账号事件 ==============================

  @Get('account-events')
  async listAccountEvents(@Query() query: PageQueryDto): Promise<PageResult<AccountEventRecord>> {
    return this.assetsService.listAccountEvents(query.page, query.pageSize);
  }

  @Post('account-events')
  async createAccountEvent(
    @Body() dto: CreateAccountEventDto,
    @Req() req: Request,
  ): Promise<AccountEventRecord> {
    return this.assetsService.createAccountEvent(dto, actorOf(req));
  }

  // ============================== 治理配置 ==============================

  @Get('settings')
  async getSettings(): Promise<AppSettings> {
    return this.assetsService.getSettings();
  }

  @Put('settings')
  async updateSettings(@Body() dto: UpdateSettingsDto, @Req() req: Request): Promise<AppSettings> {
    return this.assetsService.updateSettings(dto, actorOf(req));
  }
}
