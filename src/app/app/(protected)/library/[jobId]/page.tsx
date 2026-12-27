"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { pollStatus, setBendSaved } from "@/lib/api/niche-bend";
import type { NicheBendSopResult } from "@/lib/types";
import { SopSkeleton } from "@/components/skeletons/DashboardSkeletons";
import { StepSop } from "@/components/features/niche-bend/StepSop";

export default function LibraryItemPage() {
  const params = useParams<{ jobId: string }>();
  const jobId = params.jobId;
  const router = useRouter();

  const [sop, setSop] = useState<NicheBendSopResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [savingToggle, setSavingToggle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    pollStatus(jobId)
      .then((status) => {
        if (cancelled) return;
        if (!status.sop) {
          setError("This bend doesn't have a saved SOP.");
          return;
        }
        setSop(status.sop);
        setSaved(status.saved);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load this SOP. It may have been deleted.");
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const handleToggleSaved = async () => {
    const nextSaved = !saved;
    setSavingToggle(true);
    try {
      const status = await setBendSaved(jobId, nextSaved);
      setSaved(status.saved);
    } finally {
      setSavingToggle(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pt-1">
      <Link
        href="/library"
        className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-(--vs-grey) pr-3.5 pl-2.5 text-[13px] font-medium text-heading transition-colors hover:bg-(--vs-grey-hover)"
      >
        <ArrowLeft className="h-4 w-4" />
        Library
      </Link>

      {error && <p className="text-sm text-danger">{error}</p>}

      {!error && !sop && <SopSkeleton />}

      {sop && (
        <StepSop
          sop={sop}
          onReset={() => router.push("/bend")}
          saved={saved}
          savingToggle={savingToggle}
          onToggleSaved={handleToggleSaved}
        />
      )}
    </div>
  );
}
