import { Logger } from '@nestjs/common';

export class AppLogger extends Logger {
  logRequest(method: string, url: string) {
    this.log(`[REQUEST] ${method} ${url}`);
  }
  logError(message: string, trace?: string) {
    this.error(`[ERROR] ${message}`, trace);
  }
}
