import { Controller, Post, Body } from '@nestjs/common';
import { AgentService } from './agent.service';

class AgentRequestDto {
  message: string;
  sessionId: string;
}

@Controller('agent')
export class AgentController {
  constructor(private agentService: AgentService) {}

  @Post('process')
  async handleMessage(@Body() body: AgentRequestDto) {
    return this.agentService.processRequest(body.message, body.sessionId);
  }
}