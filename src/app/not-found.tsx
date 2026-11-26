import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-20 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted">There&apos;s nothing at this address.</p>
      <Link href="/" className="mt-6 inline-block text-accent underline underline-offset-4">Scan a profile</Link>
    </div>
  );
}
