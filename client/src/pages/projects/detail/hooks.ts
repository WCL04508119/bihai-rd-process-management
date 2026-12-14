import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/** 写操作成功后统一刷新项目详情与项目列表 */
export const useProjectRefresh = (projectId: string): (() => Promise<void>) => {
  const queryClient = useQueryClient();

  return useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    await queryClient.invalidateQueries({ queryKey: ['projects'] });
  }, [projectId, queryClient]);
};
