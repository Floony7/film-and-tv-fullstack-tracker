import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (validationErrors: ValidationError[]) => {
        const errors: Record<string, string[]> = {};

        for (const validationError of validationErrors) {
          const messages = validationError.constraints
            ? Object.values(validationError.constraints)
            : [];

          if (messages.length > 0) {
            errors[validationError.property] = messages;
          }
        }

        return new BadRequestException({
          message: 'Validation failed',
          errors,
        });
      },
    }),
  );
  app.enableCors();
  await app.listen(3000);
}

bootstrap();
