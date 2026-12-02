import type { Metadata } from "next";
import Link from "next/link";
import { getDesignerDirectory } from "@/lib/trade";
import { TRADE_TYPE_LABEL } from "@/lib/trade-constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Designer Community, THH Living",
  description:
    "Discover designers, architects and landscape professionals who create with THH Living.",
};

export default async function DesignersPage() {
  const designers = await getDesignerDirectory();

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white min-h-screen pt-27.5 lg:pt-30">
        <section className="px-6 lg:px-12 pt-12 lg:pt-16 pb-10 text-center">
          <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-4">
            Designer Community
          </p>
          <h1 className="font-serif text-4xl lg:text-6xl font-light tracking-tight">
            Meet the Designers
          </h1>
          <p className="mt-5 text-[15px] font-light text-warm-muted max-w-2xl mx-auto leading-[1.8]">
            Independent designers, architects and landscape professionals who craft
            outdoor spaces with THH Living. Browse their work, or join them.
          </p>
          <Link
            href="/trade"
            className="mt-7 inline-flex items-center gap-2 border border-warm-white/40 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:border-gold-soft hover:text-gold-soft transition-colors"
          >
            Join as a Professional
          </Link>
        </section>

        <section className="px-6 lg:px-12 py-12 lg:py-16">
          <div className="max-w-[1400px] mx-auto">
            {designers.length === 0 ? (
              <div className="border border-hairline bg-night-soft py-20 text-center">
                <p className="font-serif italic text-xl text-warm-muted">
                  Our designer community is growing, check back soon.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {designers.map(({ account, cover, projectCount, totalLikes }) => (
                  <Link
                    key={account.id}
                    href={`/designers/${account.userId}`}
                    className="group flex flex-col overflow-hidden border border-hairline bg-night-soft transition-colors hover:border-gold-soft/40"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-night-card">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt={account.companyName} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-night-card to-night" />
                      )}
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-3">
                        <Avatar url={account.avatarUrl} name={account.companyName} />
                        <div className="min-w-0">
                          <h2 className="font-serif text-xl font-light text-warm-white truncate group-hover:text-gold-soft transition-colors">
                            {account.companyName}
                          </h2>
                          <p className="text-[11px] tracking-[0.14em] uppercase text-gold-soft/80">
                            {TRADE_TYPE_LABEL[account.type]}
                          </p>
                        </div>
                      </div>
                      {account.location && (
                        <p className="mt-3 text-[12px] font-light text-warm-dim">{account.location}</p>
                      )}
                      <div className="mt-4 flex items-center gap-4 text-[12px] font-light text-warm-muted">
                        <span>{projectCount} project{projectCount === 1 ? "" : "s"}</span>
                        <span className="text-warm-dim">·</span>
                        <span>♥ {totalLikes}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Avatar({ url, name }: { url: string | null; name: string }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={name} className="h-11 w-11 rounded-full object-cover border border-hairline shrink-0" />
    );
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-soft/15 text-gold-soft font-serif text-lg">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
