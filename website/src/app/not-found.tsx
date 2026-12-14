import Link from "next/link";

// Shown for unknown URLs (exported as out/404.html).
export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-screen w-full max-w-page flex-col items-start justify-center gap-6 px-6"
    >
      <h1 className="text-h1 tracking-h1">Page not found</h1>
      <p className="text-18 text-ink-muted">
        The page you are looking for does not exist.
      </p>
      <Link href="/" className="btn btn-primary px-[22px]">
        Back to home
      </Link>
    </main>
  );
}
