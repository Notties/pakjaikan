import Link from "next/link";
import type { ReactNode } from "react";

/** The name, in the middle. It is a way home from every page but home. */
export function SiteHeader({
  name,
  home,
  children,
}: {
  name: string;
  home?: string;
  children?: ReactNode;
}) {
  return (
    <header className="site-header">
      {home ? (
        <Link href={home} className="wordmark">
          {name}
        </Link>
      ) : (
        <span className="wordmark">{name}</span>
      )}
      {children}
    </header>
  );
}
