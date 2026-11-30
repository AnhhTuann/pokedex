import { useQuery, gql } from '@apollo/client';
import { useAuthStore } from '../lib/authStore';

export const ME_QUERY = gql`
  query Me {
    me {
      id
      username
      email
      isAdmin
    }
  }
`;

export function useIsAdmin() {
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);
  const { data, loading, error } = useQuery(ME_QUERY, {
    skip: !token,
    fetchPolicy: 'no-cache',
    context: { queryDeduplication: false },
  });

  return {
    isAdmin: Boolean(token && !loading && !error && data?.me?.id === userId && data?.me?.isAdmin === true),
    loading: Boolean(token) && loading,
    error,
  };
}
