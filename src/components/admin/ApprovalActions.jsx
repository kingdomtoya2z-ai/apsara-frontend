"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Check, X } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { AD_TYPE_COSTS } from "@/lib/site";
import { cn } from "@/lib/utils";
import { isExpiredAd } from "@/lib/adRules";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Approve / reject controls for one ad.
 *
 * PUT /api/v1/product/admin/approve/{adId}  {}  or  { adType } for re-approval
 * PUT /api/v1/product/admin/reject/{adId}   { reason }
 *
 * Re-approving a paid ad re-deducts coins, so it asks for confirmation first
 * (same rule as the React admin).
 */
export function ApprovalActions({
  ad,
  onDone,
  layout = "row",
  allowReApprove = true,
}) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const status = ad?.status;
  const adType = String(ad?.adType || "free").toLowerCase();
  const cost = AD_TYPE_COSTS[adType] || 0;

  /*
   * An expired ad is not approved back to life: that would bypass the renewal
   * payment. The owner renews it as Golden or Premium instead.
   */
  if (isExpiredAd(ad)) {
    return (
      <p className="text-[12px] font-medium text-ink-500">
        Expired — the owner must renew this ad.
      </p>
    );
  }

  const approve = async () => {
    if (cost > 0) {
      const ok = window.confirm(
        `Approving this ${adType} ad will deduct ${cost} coins from the user's account. Continue?`,
      );
      if (!ok) return;
    }
    setBusy(true);
    try {
      const payload = status === "rejected" ? { adType } : {};
      const data = await authFetch(API_ENDPOINTS.ADMIN_APPROVE_AD(ad._id), {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      toast.success(
        data?.coinsDeducted > 0
          ? `Approved. ${data.coinsDeducted} coins deducted.`
          : "Advertisement approved",
      );
      setRejecting(false);
      onDone?.(data);
    } catch (err) {
      toast.error(err.message || "Failed to approve ad");
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!reason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }
    setBusy(true);
    try {
      await authFetch(API_ENDPOINTS.ADMIN_REJECT_AD(ad._id), {
        method: "PUT",
        body: JSON.stringify({ reason: reason.trim() }),
      });
      toast.success("Advertisement rejected");
      setRejecting(false);
      setReason("");
      onDone?.();
    } catch (err) {
      toast.error(err.message || "Failed to reject ad");
    } finally {
      setBusy(false);
    }
  };

  const vertical = layout === "stack";

  return (
    <div className={cn(vertical ? "space-y-2.5" : "flex flex-wrap gap-2")}>
      <button
        type="button"
        onClick={approve}
        disabled={busy || status === "approved"}
        className={buttonClasses("success", "sm", vertical ? "w-full" : "")}
      >
        {busy ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Check className="size-3.5" aria-hidden="true" />
        )}
        {status === "rejected" && allowReApprove
          ? "Re-approve"
          : status === "approved"
            ? "Approved"
            : "Approve"}
      </button>

      <button
        type="button"
        onClick={() => setRejecting((v) => !v)}
        disabled={busy || status === "rejected"}
        className={buttonClasses(
          status === "approved" ? "secondary" : "danger",
          "sm",
          vertical ? "w-full" : "",
        )}
      >
        <X className="size-3.5" aria-hidden="true" />
        {status === "rejected" ? "Rejected" : "Reject"}
      </button>

      {rejecting ? (
        <div
          className={cn(
            "rounded-[10px] border border-red-200 bg-danger-soft p-3.5",
            vertical ? "" : "w-full",
          )}
        >
          <label
            htmlFor={`reason-${ad._id}`}
            className="mb-1.5 block text-[13px] font-semibold text-ink-800"
          >
            Reason for rejection
          </label>
          <textarea
            id={`reason-${ad._id}`}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain what needs to change…"
            className="w-full rounded-[8px] border border-hairline bg-white px-3 py-2 text-[13.5px] outline-none focus:border-danger focus:shadow-[0_0_0_3px_var(--color-danger-soft)]"
          />
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={reject}
              disabled={busy}
              className={buttonClasses("danger", "sm")}
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Confirm rejection
            </button>
            <button
              type="button"
              onClick={() => setRejecting(false)}
              className={buttonClasses("secondary", "sm")}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
