import { APP_FILTER } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { PlatformModule } from '@lark-apaas/fullstack-nestjs-core';

import { GlobalExceptionFilter } from './common/filters/exception.filter';
import { ViewModule } from './modules/view/view.module';
import { AppauthModule } from './modules/appauth/appauth.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { LabModule } from './modules/lab/lab.module';
import { QualityModule } from './modules/quality/quality.module';
import { AssetsModule } from './modules/assets/assets.module';

@Module({
  imports: [
    PlatformModule.forRoot(),
    AppauthModule,
    ProjectsModule,
    LabModule,
    QualityModule,
    AssetsModule,
    ViewModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
