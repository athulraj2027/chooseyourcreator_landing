"use client";

import { Button, ConfirmButton } from "@/components/ui";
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
    state.data.following ? (
      <ConfirmButton variant="ghost" size="sm" loading={toggle.isPending} onConfirm={() => toggle.mutate(undefined)} confirm={{ title: "Unfollow this brand?", text: "You will stop getting alerts about their new campaigns.", confirmLabel: "Unfollow" }}>
        Following
      </ConfirmButton>
    ) : (
      <Button variant="primary" size="sm" loading={toggle.isPending} onClick={() => toggle.mutate(undefined)}>
        Follow
      </Button>
    )
  );
}
