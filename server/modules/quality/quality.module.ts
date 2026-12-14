import { Module } from '@nestjs/common';
import { AppauthModule } from '@server/modules/appauth/appauth.module';
import { QualityController } from './quality.controller';
import { QualityService } from './quality.service';

@Module({
  imports: [AppauthModule],
  controllers: [QualityController],
  providers: [QualityService],
})
export class QualityModule {}
