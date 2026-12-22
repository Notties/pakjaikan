import Link from "next/link";
import type { ReactNode, Ref } from "react";

/** The name, in the middle. It is a way home from every page but home. */
export function SiteHeader({
  name,
  home,
  nameRef,
  children,
}: {
  name: string;
  home?: string;
  /** The opening brings the name in. */
  nameRef?: Ref<HTMLSpanElement>;
  children?: ReactNode;
}) {
  return (
    <header className="site-header">
      {home ? (
        <Link href={home} className="wordmark">
          {name}
        </Link>
      ) : (
        <span ref={nameRef} className="wordmark">{name}</span>
      )}
      {children}
    </header>
  );
}
