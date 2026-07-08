import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class WriteAuthGuard implements CanActivate {
  private readonly expectedToken = process.env.WRITE_TOKEN ?? 'dev-write-token';

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | string[] | undefined> }>();
    const tokenHeader = request.headers['x-write-token'];
    const token = Array.isArray(tokenHeader) ? tokenHeader[0] : tokenHeader;

    if (token !== this.expectedToken) {
      throw new UnauthorizedException('Missing or invalid x-write-token header');
    }

    return true;
  }
}
