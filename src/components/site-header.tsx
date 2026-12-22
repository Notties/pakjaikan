import Link from "next/link";
import type { ReactNode } from "react";

/** The name, in the middle. It is a way home from every page but home. */
export function SiteHeader({
  home,
  children,
}: {
  home?: string;
  children?: ReactNode;
}) {
  return (
    <header className="site-header">
      {home ? (
        <Link href={home} className="wordmark">
          unsent
        </Link>
      ) : (
        <span className="wordmark">unsent</span>
      )}
      {children}
    </header>
  );
}
