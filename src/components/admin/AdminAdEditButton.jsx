"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { authFetch, useAuth } from "@/context/AuthContext";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { buttonClasses } from "@/components/ui/Button";
import { AdDetailModal } from "@/components/admin/AdDetailModal";

/**
 * Admin-only "Edit" action on a public listing row.
 *
 * Rendered only when the listing page was reached through the site search
 * (`?from=search`), and it returns nothing for a normal visitor. That keeps the
 * public results identical for everyone except a logged-in admin who is
 * searching.
 *
 * The listing hands this component only an id and a title. A card's product is
 * the listing-safe copy (`forListing`), which has contact details stripped from
 * free and golden ads; editing from that copy would blank those fields on save.
 * So the full ad is fetched by id when the button is clicked.
 */
export function AdminAdEditButton({ adId, title }) {
  const { user } = useAuth();
  const router = useRouter();
  const [ad, setAd] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user?.role !== "admin") return null;

  const load = async () => {
    if (loading || !adId) return;
    setLoading(true);
    try {
      const data = await authFetch(API_ENDPOINTS.GET_PRODUCT(adId));
      if (!data?.product) throw new Error("Could not load this ad");
      setAd(data.product);
      setOpen(true);
    } catch (err) {
      toast.error(err.message || "Could not load this ad");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={load}
        disabled={loading}
        aria-label={`Edit ${title || "ad"}`}
        title="Edit ad"
        className={buttonClasses("secondary", "sm")}
      >
        {loading ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Pencil className="size-3.5" aria-hidden="true" />
        )}
        Edit
      </button>

      <AdDetailModal
        ad={ad}
        open={open}
        onClose={() => setOpen(false)}
        onUpdated={() => router.refresh()}
        initialEditing
      />
    </>
  );
}
