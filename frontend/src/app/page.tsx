import Link from "next/link";
import ClaimFunds from "@/components/ClaimFunds";

export default function Home() {
  return <main className="shell pb-16">
    <section className="grid items-center gap-8 border-b border-rule py-9 sm:py-12 lg:grid-cols-[0.94fr_1.06fr] lg:gap-14 lg:py-16">
      <div>
        <h1 className="font-display text-[clamp(3.4rem,6.8vw,6rem)] leading-[.96] tracking-[-.04em]">
          The on-chain<br/><em className="text-clay">auction room.</em>
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">Mint an artwork, list it on Sepolia, or collect it with a winning bid.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/marketplace" className="action">Browse auctions <span aria-hidden="true">→</span></Link>
          <Link href="/mint" className="text-action">Mint an NFT</Link>
        </div>
      </div>
      <figure>
        <div className="print" role="img" aria-label="Original line study of intertwined copper, ivory and dark ink ellipses">
          {Array.from({length: 100}, (_, i) => <i key={i} className="print-ring" style={{
            transform: `translate(-50%, -50%) rotate(${i * 1.8 - 70}deg) translateX(${Math.sin(i * Math.PI / 50) * 17}%) scaleY(${0.35 + i / 140})`
          }}/>)}
        </div>
        <figcaption className="mt-2 flex items-baseline justify-between gap-4 text-xs text-muted"><i className="font-display text-base">Orbit study</i>Generative linework</figcaption>
      </figure>
    </section>
    <section id="guide" className="scroll-mt-5 pt-9 sm:pt-12" aria-labelledby="guide-title">
      <h2 id="guide-title" className="font-display text-4xl tracking-tight">Tester guide</h2>
      <ol className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-8">
        <li><GuideStep number="01" title="Connect on Sepolia">Connect your wallet. Sepolia ETH covers transaction fees.</GuideStep>
          <a className="text-action" href="https://cloud.google.com/application/web3/faucet/ethereum/sepolia" target="_blank" rel="noreferrer">Get Sepolia ETH ↗</a></li>
        <li><GuideStep number="02" title="Get bidding funds">Claim mock USDC for your bids. These tokens are for testing only.</GuideStep><ClaimFunds/></li>
        <li><GuideStep number="03" title="Bid and settle">Approve USDCM, then bid above the price. The first bid starts a one-minute auction. Anyone can finalize it.</GuideStep>
          <Link href="/marketplace" className="text-action">Find an auction →</Link></li>
      </ol>
    </section>
  </main>;
}

function GuideStep({number, title, children}: {number: string; title: string; children: React.ReactNode}) {
  return <div className="mb-3 border-t border-rule pt-4">
    <h3 className="flex items-baseline gap-3 font-display text-2xl"><span className="font-sans text-xs tabular-nums text-clay">{number}</span>{title}</h3>
    <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{children}</p>
  </div>;
}
