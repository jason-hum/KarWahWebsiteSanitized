"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type UseProductFavoritesOptions = {
  enabled?: boolean;
};

type FavoriteStatusMap = Record<string, boolean>;

export function useProductFavorites(
  productIds: string[],
  options?: UseProductFavoritesOptions
) {
  const enabled = options?.enabled ?? true;

  const sanitizedIds = useMemo(() => {
    const normalized = productIds
      .map((id) => id?.trim() ?? "")
      .filter((id) => id.length > 0);
    return Array.from(new Set(normalized));
  }, [productIds]);

  const idsQuery = useMemo(
    () => sanitizedIds.map((id) => encodeURIComponent(id)).join(","),
    [sanitizedIds]
  );

  const [statusMap, setStatusMap] = useState<FavoriteStatusMap>({});
  const [isLoading, setIsLoading] = useState(false);
  const [savingMap, setSavingMap] = useState<FavoriteStatusMap>({});
  const statusRef = useRef(statusMap);
  const savingRef = useRef(savingMap);

  useEffect(() => {
    statusRef.current = statusMap;
  }, [statusMap]);

  useEffect(() => {
    savingRef.current = savingMap;
  }, [savingMap]);

  useEffect(() => {
    if (!enabled || sanitizedIds.length === 0) {
      setStatusMap({});
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    fetch(`/api/favorites/ids?ids=${idsQuery}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Unable to load favorites");
        }
        const payload = await res.json();
        const saved = new Set<string>(payload.saved ?? []);
        const nextMap: FavoriteStatusMap = sanitizedIds.reduce((acc, id) => {
          acc[id] = saved.has(id);
          return acc;
        }, {} as FavoriteStatusMap);
        setStatusMap(nextMap);
      })
      .catch(() => {
        setStatusMap(
          sanitizedIds.reduce((acc, id) => {
            acc[id] = false;
            return acc;
          }, {} as FavoriteStatusMap)
        );
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [enabled, idsQuery, sanitizedIds]);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!enabled) return;
      if (savingRef.current[productId]) return;

      const currentlySaved = Boolean(statusRef.current[productId]);

      setStatusMap((prev) => ({
        ...prev,
        [productId]: !currentlySaved,
      }));
      setSavingMap((prev) => ({ ...prev, [productId]: true }));

      try {
        const response = await fetch(`/api/favorites/${encodeURIComponent(productId)}`, {
          method: currentlySaved ? "DELETE" : "POST",
        });
        if (!response.ok) {
          throw new Error("Failed to update favorite");
        }
      } catch (error) {
        setStatusMap((prev) => ({
          ...prev,
          [productId]: currentlySaved,
        }));
        throw error;
      } finally {
        setSavingMap((prev) => {
          const next = { ...prev };
          delete next[productId];
          return next;
        });
      }
    },
    [enabled]
  );

  return {
    statusMap,
    isLoading,
    savingMap,
    toggleFavorite,
  };
}
