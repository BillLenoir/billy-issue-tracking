import { GraphQLError, GraphQLScalarType } from 'graphql';

/** Woven for every z.date() (see schema.ts). */
export const DateTime = new GraphQLScalarType<Date, string>({
  name: 'DateTime',
  description: 'An instant in time, as an ISO 8601 string in UTC (2026-12-19T10:30:00.000Z).',
  serialize: (value) => {
    if (!(value instanceof Date)) {
      throw new TypeError('DateTime can only serialize a Date');
    }
    return value.toISOString();
  },
  parseValue: (value) => {
    const date = typeof value === 'string' ? new Date(value) : undefined;
    if (!date || Number.isNaN(date.getTime())) {
      throw new GraphQLError('DateTime must be an ISO 8601 string', {
        extensions: { code: 'BAD_USER_INPUT' },
      });
    }
    return date;
  },
});
