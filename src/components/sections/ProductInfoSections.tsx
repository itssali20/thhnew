import type { Spec } from "@/data/products";
import type { ProductDocs } from "@/lib/product-meta";

const DEFAULT_WHATS_INCLUDED = [
  "1 × THH Living Light Fixture",
  "Mounting Hardware",
  "Installation Instructions",
  "Warranty Information",
];

const DOC_LABELS: { key: keyof ProductDocs; label: string }[] = [
  { key: "installPdfUrl", label: "Installation Guide (PDF)" },
  { key: "userManualUrl", label: "User Manual" },
  { key: "wiringDiagramUrl", label: "Wiring Diagram" },
  { key: "smartSetupUrl", label: "Smart App Setup Guide" },
  { key: "videoInstallUrl", label: "Video Installation" },
];

function DocIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-gold-ink shrink-0" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M9 15l2 2 4-4" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gold-ink shrink-0 mt-0.5" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** Shared heading-left / content-right row, the consistent premium block used site-wide. */
function Block({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_3fr] gap-8 lg:gap-20 py-14 lg:py-16 border-t border-line-light first:border-t-0 first:pt-0">
      <div className="lg:pt-1.5">
        <h2 className="font-serif text-2xl lg:text-[30px] font-normal text-ink">{heading}</h2>
        <div className="h-px bg-gold-ink/50 mt-4 max-w-[120px]" />
      </div>
      <div>{children}</div>
    </div>
  );
}

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-[15px] font-normal text-ink leading-[1.7]">
          <CheckIcon />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <p className="text-[15px] font-normal text-ink-muted leading-[1.8] whitespace-pre-line">{text}</p>
  );
}

/**
 * The consistent, ordered information region shown on every product page below
 * the hero. Data-driven blocks (Key Features, Specifications, Dimensions,
 * Installation, What's Included) render only when the product has that
 * content, so the layout stays clean and never shows an empty section.
 */
export default function ProductInfoSections({
  keyFeatures,
  specs,
  dimensions,
  installation,
  whatsIncluded,
  docs,
}: {
  keyFeatures?: string[];
  specs?: Spec[];
  dimensions?: string;
  installation?: string;
  whatsIncluded?: string[];
  docs?: ProductDocs;
}) {
  const hasFeatures = !!keyFeatures?.length;
  const hasSpecs = !!specs?.length;
  // Every product shows What's Included, admin-editable per SKU, with a
  // sensible default when nothing specific has been entered yet.
  const included = whatsIncluded?.length ? whatsIncluded : DEFAULT_WHATS_INCLUDED;
  const availableDocs = DOC_LABELS.filter((d) => docs?.[d.key]);

  return (
    <section className="bg-ivory py-16 lg:py-24 px-6 lg:px-14">
      <div className="max-w-[1180px] mx-auto">
        {hasFeatures && (
          <Block heading="Key Features">
            <FeatureList items={keyFeatures!} />
          </Block>
        )}

        {hasSpecs && (
          <Block heading="Technical Specifications">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-14 lg:gap-x-20">
              {specs!.map((spec) => (
                <div key={spec.label} className="py-4 border-b border-line-light">
                  <dt className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-dim mb-1.5">
                    {spec.label}
                  </dt>
                  <dd className="text-[15px] font-normal text-ink">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </Block>
        )}

        {dimensions && (
          <Block heading="Dimensions">
            <Prose text={dimensions} />
          </Block>
        )}

        {installation && (
          <Block heading="Installation">
            <Prose text={installation} />
          </Block>
        )}

        <Block heading="What's Included">
          <FeatureList items={included} />
        </Block>

        {availableDocs.length > 0 && (
          <Block heading="Installation Guide">
            <p className="text-[15px] font-normal text-ink-muted leading-[1.8] mb-5">
              Documents specific to this product. Download or view the guides you need for a clean install.
            </p>
            <ul className="space-y-3">
              {availableDocs.map((d) => (
                <li key={d.key}>
                  <a
                    href={docs![d.key]!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 text-[14px] font-medium text-ink hover:text-gold-ink transition-colors"
                  >
                    <DocIcon />
                    {d.label}
                    <span className="text-ink-dim">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </Block>
        )}

      </div>
    </section>
  );
}
