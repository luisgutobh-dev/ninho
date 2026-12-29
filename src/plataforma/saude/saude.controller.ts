import { Controller, Get } from '@nestjs/common';

@Controller('saude')
export class SaudeController {
  @Get()
  verificar(): { estado: 'ok' } {
    return { estado: 'ok' };
  }
}
