import { GraphQLError } from 'graphql';
import { z } from 'zod';
import { DomainError } from '../domain/errors.js';

/** Validates resolver input with Zod, reporting failures as BAD_USER_INPUT. */
export function parseInput<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new GraphQLError(z.prettifyError(result.error), {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }

  return result.data;
}

/** Runs a domain operation, turning a DomainError into a GraphQL error with the same code. */
export function callDomain<T>(operation: () => T): T {
  try {
    return operation();
  } catch (error) {
    if (error instanceof DomainError) {
      throw new GraphQLError(error.message, { extensions: { code: error.code } });
    }
    throw error;
  }
}
