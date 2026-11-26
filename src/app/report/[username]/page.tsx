import { Suspense } from "react";
import { ErrorPanel, ReportSkeleton } from "@/components/report/report-states";
import { ReportView } from "@/components/report/report-view";
import { scanProfile } from "@/lib/scan";

async function Report({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  const outcome = await scanProfile(decoded);
  if (!outcome.ok) return <ErrorPanel error={outcome.error} username={decoded} />;
  return <ReportView scan={outcome.data} />;
}

export default function ReportPage({ params }: { params: Promise<{ username: string }> }) {
  return (
    <Suspense fallback={<ReportSkeleton />}>
      <Report params={params} />
    </Suspense>
  );
}
