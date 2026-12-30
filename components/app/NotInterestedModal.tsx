"use client";

import { useState } from "react";
import { Button, Modal, TextAreaField } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { useAction } from "@/lib/query";
import type { CreatorProfile } from "@/lib/types";

const MAX = 500;

/** Asks why, then marks the creator not interested. The reason is only ever shown to this brand. */
export function NotInterestedModal({ creator, onClose }: { creator: CreatorProfile; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const missing = !reason.trim();
  const mark = useAction(() => api(`/followers/not-interested/${creator.id}`, { method: "PUT", body: { reason: reason.trim() } }), {
    invalidate: ["/followers", "/creators", "/campaigns"],
    success: `${creator.displayName} moved to Not interested`,
    onSuccess: onClose,
  });
  const error = fieldErrors(mark.error).reason ?? (touched && missing ? "Give a reason" : undefined);
  return (
    <Modal
      open
      onClose={onClose}
      tone="danger"
      title={`Not interested in ${creator.displayName}?`}
      footer={
        <>
          <Button variant="ghost" className="min-h-11" onClick={onClose}>Cancel</Button>
          <Button variant="danger" className="min-h-11" type="submit" form="not-interested" disabled={missing} loading={mark.isPending}>Not interested</Button>
        </>
      }
    >
      <form
        id="not-interested"
        noValidate
        className="form-shell space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!missing) mark.mutate(undefined);
        }}
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>They are removed from your followers and suggestions, and can no longer see your campaigns.</li>
          <li>Their open applications are rejected and pending invitations cancelled. Undoing does not bring these back.</li>
          <li>Agreements already made carry on.</li>
        </ul>
        <TextAreaField
          label="Reason"
          required
          rows={4}
          maxLength={MAX}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          error={error}
          hint="Only your brand sees this."
          className="[&_textarea]:!text-base sm:[&_textarea]:!text-sm"
        />
      </form>
    </Modal>
  );
}
