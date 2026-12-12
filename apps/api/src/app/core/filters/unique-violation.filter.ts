// unique-violation.filter.ts
import { ArgumentsHost, Catch, ConflictException, ExceptionFilter } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

export function isUniqueViolation(err: unknown): boolean {
  if (!(err instanceof QueryFailedError)) return false;

  return err.driverError.code === 'SQLITE_CONSTRAINT_UNIQUE';
}

@Catch(QueryFailedError)
export class UniqueViolationFilter extends BaseExceptionFilter implements ExceptionFilter {
  override catch(exception: QueryFailedError, host: ArgumentsHost) {
    if (isUniqueViolation(exception)) {
      // e.g. "UNIQUE constraint failed: users.email-token" -> field "email-token"
      const field = /failed: \w+\.(\w+)/.exec(exception.message)?.[1];
      return super.catch(new ConflictException(field ? `${field} already exists` : 'Resource already exists'), host);
    }
    return super.catch(exception, host); // anything else: default handling
  }
}
