import { Module } from '@nestjs/common';
import { AppauthController } from './appauth.controller';
import { AppauthService } from './appauth.service';
import { AppAdminGuard, AppAuthGuard } from './app-auth.guard';

@Module({
  controllers: [AppauthController],
  providers: [AppauthService, AppAuthGuard, AppAdminGuard],
  exports: [AppauthService, AppAuthGuard, AppAdminGuard],
})
export class AppauthModule {}
