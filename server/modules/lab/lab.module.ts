import { Module } from '@nestjs/common';
import { AppauthModule } from '@server/modules/appauth/appauth.module';
import { LabController } from './lab.controller';
import { LabService } from './lab.service';

@Module({
  imports: [AppauthModule],
  controllers: [LabController],
  providers: [LabService],
  exports: [LabService],
})
export class LabModule {}
