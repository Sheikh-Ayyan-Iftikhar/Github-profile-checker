import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareForm } from "@/components/compare/compare-form";
import { CompareView } from "@/components/compare/compare-view";
import { ErrorPanel, ReportSkeleton } from "@/components/report/report-states";
import { scanProfile } from "@/lib/scan";
import { parseUsername } from "@/lib/username";

export const metadata: Metadata = { title: "Compare two profiles" };

type SP = Promise<{ a?: string; b?: string }>;

async function Result({ searchParams }: { searchParams: SP }) {
  const { a = "", b = "" } = await searchParams;
  if (!a && !b) return null;
  const pa = parseUsername(a);
  const pb = parseUsername(b);
  if (!pa.ok || !pb.ok) {
    return <p role="alert" className="mx-auto w-full max-w-6xl px-5 text-bad sm:px-8">{!pa.ok ? `First profile: ${pa.message}` : !pb.ok ? `Second profile: ${pb.message}` : ""}</p>;
  }
  const [ra, rb] = await Promise.all([scanProfile(pa.username), scanProfile(pb.username)]);
  if (!ra.ok) return <ErrorPanel error={ra.error} username={pa.username} />;
  if (!rb.ok) return <ErrorPanel error={rb.error} username={pb.username} />;
  return <CompareView a={ra.data} b={rb.data} />;
}

export default function ComparePage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-5 pb-8 pt-12 sm:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">Compare two profiles</h1>
        <p className="mt-3 max-w-xl text-muted">See how two public GitHub profiles stack up, category by category, and what each could borrow from the other. A comparison uses about 60 GitHub requests, so set a token if you hit the limit.</p>
        <div className="mt-8"><Suspense fallback={<CompareForm />}><FormWithValues searchParams={searchParams} /></Suspense></div>
      </section>
      <Suspense fallback={<ReportSkeleton />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FormWithValues({ searchParams }: { searchParams: SP }) {
  const { a = "", b = "" } = await searchParams;
  return <CompareForm a={a} b={b} />;
}
