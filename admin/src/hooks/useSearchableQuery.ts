// src/hooks/useSearchableQuery.ts
import { useQuery } from '@tanstack/react-query';
import { _axios } from '@/lib/axios';

export type Option = { id: string | number; name: string };

/**
 * Generic searchable dropdown hook.
 * - When `search` is empty → returns the last `limit` items (your API already does this).
 * - When `search` changes → filters server-side with `q`.
 */
export const useSearchableQuery = <T extends Option = Option>(
  key: string,
  endpoint: string,
  search: string,
  limit = 10
) => {
  return useQuery({
    queryKey: [key, search],
    queryFn: async () => {
      const res = await _axios.get(endpoint, {
        params: {
          // send `undefined` when empty → your backend treats missing `q` as “no filter”
          q: search.trim() || undefined,
          limit,
          page: 1,
        },
      });
      return res.data.data as T[];
    },
    
    staleTime: 30_000,
    retry: false,
  });
};