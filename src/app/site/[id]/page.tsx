"use client";

import React, { use, useEffect, useState } from "react";
import { getKV } from "@/lib/storage";
import { decodeSitePayload, type SiteProject } from "@/lib/siteBuilder";
import { SiteRenderer } from "@/components/site/SiteRenderer";

export default function StandaloneSitePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [site, setSite] = useState<SiteProject | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const searchParams =
          typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
        const token = searchParams?.get("d");
        if (token) {
          const decoded = decodeSitePayload(token);
          if (decoded && active) {
            setSite(decoded);
            setLoading(false);
            return;
          }
        }
        const saved = await getKV<SiteProject[]>("hg_sites_v1", []);
        const match = Array.isArray(saved) ? saved.find((s) => s.id === id) : undefined;
        if (active) setSite(match || null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-slate-600 text-sm">
        Loading site...
      </div>
    );
  }

  if (!site) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-6 text-center">
        <h1 className="text-xl font-bold mb-2">Site Not Found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          This SitePress AI link is missing its site payload. Ask the creator to copy the full Share
          Link from SitePress AI.
        </p>
      </div>
    );
  }

  return <SiteRenderer site={site} />;
}
