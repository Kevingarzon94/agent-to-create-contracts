import { Module } from '@nestjs/common';
import { ToolsService } from './tools.service';
import { DatabaseModule } from '../database/database.module';

@Module({
  providers: [ToolsService],
  imports: [DatabaseModule],
  exports: [ToolsService],
})
export class ToolsModule {}
