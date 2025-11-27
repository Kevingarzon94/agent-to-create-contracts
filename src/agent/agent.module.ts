import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { ToolsModule } from '../tools/tools.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  controllers: [AgentController],
  providers: [AgentService],
  imports: [ToolsModule, ConfigModule],
})
export class AgentModule {}
