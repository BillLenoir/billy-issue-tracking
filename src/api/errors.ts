import type { Middleware } from '@gqloom/core';
import { GraphQLError } from 'graphql';
import { DomainError } from '../domain/errors.js';

/**
 * Global middleware that gives errors a code in extensions.code:
 * a DomainError keeps its own code (ISSUE_CYCLE, TAG_NOT_FOUND, ...), and input that
 * fails Zod validation becomes BAD_USER_INPUT.
 */
export const errorCodes: Middleware = async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error instanceof DomainError) {
      throw new GraphQLError(error.message, { extensions: { code: error.code } });
    }
    if (isInputValidationError(error)) {
      throw new GraphQLError(error.message, { extensions: { code: 'BAD_USER_INPUT' } });
    }
    throw error;
  }
};

// GQLoom reports failed input validation as a GraphQLError carrying the schema's issues.
function isInputValidationError(error: unknown): error is GraphQLError {
  return (
    error instanceof GraphQLError &&
    error.extensions.issues !== undefined &&
    error.extensions.code === undefined
  );
}
