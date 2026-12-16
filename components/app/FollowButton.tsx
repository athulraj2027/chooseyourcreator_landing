"use client";

import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useApi } from "@/lib/query";

export function FollowButton({ brandId }: { brandId: string }) {
  const { role } = useAuth();
  const state = useApi<{ following: boolean }>(`/following/${brandId}`, undefined, { enabled: role === "CREATOR" });
  const toggle = useAction(
    () => (state.data?.following ? api(`/follow/${brandId}`, { method: "DELETE" }) : api("/follow", { method: "POST", body: { brandId } })),
    { invalidate: ["/following", "/brands"] },
  );
  if (role !== "CREATOR" || !state.data) return null;
  return (
    <Button variant={state.data.following ? "ghost" : "primary"} size="sm" loading={toggle.isPending} onClick={() => toggle.mutate(undefined)}>
      {state.data.following ? "Following" : "Follow"}
    </Button>
  );
}
