import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/services';
import { isPlatformRole, type Role } from '@/types';

export function useAdminNavBadges(role: Role | undefined) {
  const enabled = role ? isPlatformRole(role) : false;

  const { data: demoStats } = useQuery({
    queryKey: ['admin', 'demo-requests', 'stats'],
    queryFn: async () => (await adminApi.getDemoRequestStats()).data.data,
    enabled,
    refetchInterval: 60_000,
  });

  const badges: Record<string, number> = {};
  if (demoStats && demoStats.new > 0) {
    badges['/admin/demo-requests'] = demoStats.new;
  }

  return badges;
}
