import Link from "next/link";

/** The name, in the middle. It is a way home from every page but home. */
export function SiteHeader({ home }: { home?: string }) {
  return (
    <header className="site-header">
      {home ? (
        <Link href={home} className="wordmark">
          unsent
        </Link>
      ) : (
        <span className="wordmark">unsent</span>
      )}
    </header>
  );
}
