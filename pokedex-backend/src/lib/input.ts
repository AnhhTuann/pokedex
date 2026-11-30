import { GraphQLError } from 'graphql';

export function invalidInput(message: string) {
  return new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });
}
