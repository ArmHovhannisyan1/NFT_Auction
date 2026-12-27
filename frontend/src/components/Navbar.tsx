"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Navbar() {
  const path = usePathname();
  return (
    <header className="border-b border-rule">
      <div className="shell flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 sm:py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl tracking-tight">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-pine text-lg italic text-paper">S</span>
          SVG Mint
        </Link>
        <nav aria-label="Main navigation" className="order-last flex w-full items-center gap-6 text-sm sm:order-none sm:w-auto">
          {[["/marketplace", "Auctions"], ["/mint", "Mint NFT"], ["/#guide", "Tester guide"]].map(([href, label]) =>
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}
              className="py-2 text-muted hover:text-ink hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-ink">{label}</Link>)}
        </nav>
        <ConnectButton chainStatus="none" accountStatus="address" showBalance={false} />
      </div>
    </header>
  );
}
