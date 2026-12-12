import { Controller, Get } from '@nestjs/common';
import { AgentProviderDetails } from './types/agent-provider';
import { AgentService } from './agent.service';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Can.Anyone()
@Controller('agents')
export class AgentController {
  constructor(protected readonly agent: AgentService) {}

  @Get()
  getProvidersDetails(): Promise<AgentProviderDetails[]> {
    return this.agent.getProvidersDetails();
  }
}
