import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { CessationTimer } from "@/lib/types";
import { useConnectivity } from "@/hooks/useConnectivity";
import { withOfflineFallback } from "@/lib/offline-mutation";

export type CessationInput = {
  name: string;
  icon_name: string | null;
  unit_label: string;
  daily_amount: number;
  cost_per_unit: number;
  currency_symbol: string;
  quit_at: string;
  notes?: string | null;
};

const TABLE = "cessation_timers";
const key = (userId?: string) => ["cessation_timers", userId];

export function useCessationTimers(userId: string | undefined) {
  const queryClient = useQueryClient();
  const { isOffline } = useConnectivity();

  const { data: timers = [], isLoading: loading, refetch } = useQuery({
    queryKey: key(userId),
    queryFn: async (): Promise<CessationTimer[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from(TABLE)
        .select("*")
        .eq("user_id", userId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) {
        console.error("Error fetching cessation timers:", error);
        return [];
      }
      return (data ?? []) as CessationTimer[];
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 2,
  });

  const applyToCache = (fn: (rows: CessationTimer[]) => CessationTimer[]) => {
    queryClient.setQueryData<CessationTimer[]>(key(userId), (old = []) => fn(old));
  };

  const createMutation = useMutation({
    mutationFn: async (input: CessationInput) => {
      if (!userId) throw new Error("No user");
      const rows = queryClient.getQueryData<CessationTimer[]>(key(userId)) ?? [];
      const sortOrder = rows.reduce((max, r) => Math.max(max, r.sort_order ?? 0), 0) + 1;
      const payload = { user_id: userId, status: "active" as const, sort_order: sortOrder, notes: input.notes ?? null, ...input };
      return withOfflineFallback(
        async () => {
          const { data, error } = await supabase.from(TABLE).insert(payload).select("*").single();
          if (error) throw error;
          return data as CessationTimer;
        },
        TABLE,
        "insert",
        payload,
        isOffline,
      );
    },
    onSuccess: (data) => {
      if (data) applyToCache((old) => [...old, data]);
      queryClient.invalidateQueries({ queryKey: key(userId) });
    },
    onError: (e) => console.error("[Mutation] createCessationTimer failed:", e),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<CessationTimer> }) => {
      return withOfflineFallback(
        async () => {
          const { error } = await supabase.from(TABLE).update(updates).eq("id", id);
          if (error) throw error;
          return { id, updates };
        },
        TABLE,
        "update",
        { id, ...updates },
        isOffline,
      );
    },
    onSuccess: (_data, { id, updates }) => {
      applyToCache((old) => old.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    },
    onError: (e) => console.error("[Mutation] updateCessationTimer failed:", e),
  });

  const resetMutation = useMutation({
    mutationFn: async (id: string) => {
      const quit_at = new Date().toISOString();
      return withOfflineFallback(
        async () => {
          const { error } = await supabase.from(TABLE).update({ quit_at }).eq("id", id);
          if (error) throw error;
          return { id, quit_at };
        },
        TABLE,
        "update",
        { id, quit_at },
        isOffline,
      );
    },
    onSuccess: (data) => {
      if (data) applyToCache((old) => old.map((t) => (t.id === data.id ? { ...t, quit_at: data.quit_at } : t)));
    },
    onError: (e) => console.error("[Mutation] resetCessationTimer failed:", e),
  });

  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      return withOfflineFallback(
        async () => {
          const { error } = await supabase.from(TABLE).update({ status: "archived" }).eq("id", id);
          if (error) throw error;
          return id;
        },
        TABLE,
        "update",
        { id, status: "archived" },
        isOffline,
      );
    },
    onSuccess: (_data, id) => {
      applyToCache((old) => old.map((t) => (t.id === id ? { ...t, status: "archived" as const } : t)));
    },
    onError: (e) => console.error("[Mutation] archiveCessationTimer failed:", e),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return withOfflineFallback(
        async () => {
          const { error } = await supabase.from(TABLE).delete().eq("id", id);
          if (error) throw error;
          return id;
        },
        TABLE,
        "delete",
        { id },
        isOffline,
      );
    },
    onSuccess: (_data, id) => {
      applyToCache((old) => old.filter((t) => t.id !== id));
    },
    onError: (e) => console.error("[Mutation] deleteCessationTimer failed:", e),
  });

  return {
    timers,
    activeTimers: timers.filter((t) => t.status === "active"),
    archivedTimers: timers.filter((t) => t.status === "archived"),
    loading,
    refetch,
    createTimer: createMutation.mutateAsync,
    updateTimer: updateMutation.mutateAsync,
    resetTimer: resetMutation.mutateAsync,
    archiveTimer: archiveMutation.mutateAsync,
    deleteTimer: deleteMutation.mutateAsync,
    isSaving:
      createMutation.isPending || updateMutation.isPending || resetMutation.isPending || archiveMutation.isPending || deleteMutation.isPending,
  };
}
