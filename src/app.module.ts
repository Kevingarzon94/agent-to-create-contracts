import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; // <--- 1. Importar esto
import { AgentModule } from './agent/agent.module';
import { ToolsModule } from './tools/tools.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [

    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    AgentModule,
    ToolsModule,
    DatabaseModule,
  ],
})
export class AppModule {}