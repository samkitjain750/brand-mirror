import type { QueryClient } from '@tanstack/react-query';

/** Refresh dashboard + analytics after a retailer download or share. */
export function invalidateEngagementQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  void queryClient.invalidateQueries({ queryKey: ['manufacturer-analytics'] });
  void queryClient.invalidateQueries({ queryKey: ['retailers'] });
  void queryClient.invalidateQueries({ queryKey: ['templates'] });
}
