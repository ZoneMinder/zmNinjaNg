/**
 * ZoneMinder server logs for the Logs page's ZM tab, newest first, 100 rows a
 * page (refs #627). ZoneMinder's /logs API ignores filter segments, so paging
 * is the only way back in time: loadMore fetches the next page and appends it
 * while the server reports one.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getZMLogs } from '../api/logs';
import type { ProfileId, ZMLog } from '../api/types';
import { getSession } from '../services/sessions';
import { useToast } from './use-toast';
import { log, LogLevel } from '../lib/logger';

const PAGE_SIZE = 100;

export function useZMLogs(profileId: ProfileId | undefined, enabled: boolean) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [logs, setLogs] = useState<ZMLog[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // Drops a response that lands after the tab or profile changed.
  const generation = useRef(0);

  const fetchPage = useCallback(
    (pageNumber: number) => {
      if (!profileId) return;
      const gen = generation.current;
      setIsLoading(true);
      getZMLogs(getSession(profileId).client, pageNumber === 1 ? { limit: PAGE_SIZE } : { limit: PAGE_SIZE, page: pageNumber })
        .then((response) => {
          if (gen !== generation.current) return;
          const rows = response.logs.map((logData) => logData.Log);
          // Pages count from the newest row, so rows written between clicks
          // shift the next page back over rows already listed.
          setLogs((prev) => {
            if (pageNumber === 1) return rows;
            const seen = new Set(prev.map((row) => row.Id));
            return [...prev, ...rows.filter((row) => !seen.has(row.Id))];
          });
          setPage(pageNumber);
          setHasMore(response.pagination?.nextPage === true);
        })
        .catch((error) => {
          if (gen !== generation.current) return;
          toast({ title: t('common.error'), description: t('logs.zm_fetch_failed'), variant: 'destructive' });
          log.server('Failed to fetch ZM logs', LogLevel.ERROR, { error });
        })
        .finally(() => {
          if (gen === generation.current) setIsLoading(false);
        });
    },
    // `t` and `toast` would refetch on language change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profileId]
  );

  useEffect(() => {
    generation.current += 1;
    setLogs([]);
    setHasMore(false);
    if (enabled) fetchPage(1);
  }, [enabled, fetchPage]);

  const loadMore = useCallback(() => fetchPage(page + 1), [fetchPage, page]);

  return { logs, isLoading, hasMore, loadMore };
}
