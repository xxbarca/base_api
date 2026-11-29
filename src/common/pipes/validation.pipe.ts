import { ValidationPipe, ValidationPipeOptions, Type } from '@nestjs/common';

export const VALIDATION_PIPE_OPTIONS: ValidationPipeOptions = {
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  stopAtFirstError: false,
};

export class AppValidationPipe extends ValidationPipe {
  constructor(options: ValidationPipeOptions = {}) {
    super({ ...VALIDATION_PIPE_OPTIONS, ...options });
  }
}

export class DtoValidationPipe<T extends object> extends ValidationPipe {
  constructor(
    private readonly dtoClass: Type<T>,
    options: ValidationPipeOptions = {},
  ) {
    super({ ...VALIDATION_PIPE_OPTIONS, ...options });
  }

  async transform(value: unknown): Promise<T> {
    return (await super.transform(value, {
      type: 'body',
      metatype: this.dtoClass,
    })) as T;
  }
}
