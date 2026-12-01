import type { ApolloServerPlugin } from '@apollo/server';
import { GraphQLError, Kind, type SelectionSetNode } from 'graphql';
import type { GraphQLContext } from './security.js';

const ROOT_WEIGHTS: Record<string, number> = {
  pokemon: 24, pokemonList: 30, randomPokemon: 12, pokemonCatalogCounts: 12, getAllMoves: 18, getAllItems: 18,
  getAllAbilities: 18, getLocations: 18, getLocationEncounters: 24,
  getWalkthroughs: 12, checkUpdates: 80, syncNewData: 100,
};

export function enforceOperationBudget(selection: SelectionSetNode, fragments: ReadonlyMap<string, SelectionSetNode>) {
  let cost = 0;
  let authFields = 0;
  let selections = 0;

  function inspect(set: SelectionSetNode, depth: number) {
    if (depth > 12) throw new GraphQLError('Operation exceeds maximum depth', { extensions: { code: 'BAD_REQUEST', http: { status: 400 } } });
    for (const node of set.selections) {
      if (++selections > 240) {
        throw new GraphQLError('Operation is too complex', { extensions: { code: 'BAD_REQUEST', http: { status: 400 } } });
      }
      if (node.kind === Kind.FIELD) {
        const name = node.name.value;
        cost += depth === 1 ? (ROOT_WEIGHTS[name] ?? 1) : 1;
        if (cost > 240) throw new GraphQLError('Operation is too complex', { extensions: { code: 'BAD_REQUEST', http: { status: 400 } } });
        if (depth === 1 && (name === 'login' || name === 'register')) authFields++;
        if (node.selectionSet) inspect(node.selectionSet, depth + 1);
      } else if (node.kind === Kind.INLINE_FRAGMENT) {
        inspect(node.selectionSet, depth);
      } else {
        const fragment = fragments.get(node.name.value);
        if (fragment) inspect(fragment, depth);
      }
    }
  }

  inspect(selection, 1);
  if (authFields > 1) throw new GraphQLError('Use one authentication mutation per request', { extensions: { code: 'BAD_REQUEST', http: { status: 400 } } });
  return { authFields };
}

export function operationPolicy(authLimit = 10, now = Date.now): ApolloServerPlugin<GraphQLContext> {
  const requests = new Map<string, number>();
  const windowMs = 60_000;
  let resetAt = now() + windowMs;

  return {
    async requestDidStart() {
      return {
        async didResolveOperation({ document, operation, contextValue }) {
          if (!operation) return;
          const fragments = new Map(document.definitions.flatMap((definition) =>
            definition.kind === Kind.FRAGMENT_DEFINITION ? [[definition.name.value, definition.selectionSet] as const] : []));
          const { authFields } = enforceOperationBudget(operation.selectionSet, fragments);
          if (!authFields) return;
          const currentTime = now();
          if (currentTime >= resetAt) {
            requests.clear();
            resetAt = currentTime + windowMs;
          }
          const key = contextValue.clientIp ?? 'unknown';
          const count = requests.get(key) ?? 0;
          if (count >= authLimit || (!requests.has(key) && requests.size >= 10_000)) {
            throw new GraphQLError('Too many authentication requests', { extensions: {
              code: 'RATE_LIMITED',
              http: { status: 429, headers: new Map([['retry-after', String(Math.ceil((resetAt - currentTime) / 1000))]]) },
            } });
          }
          requests.set(key, count + 1);
        },
      };
    },
  };
}
