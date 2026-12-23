"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

/** QR code for `url`, drawn in the site's ink colour on white so phone cameras read it reliably. */
export default function ArQrCode({ url, size = 220 }: { url: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("qrcode").then(({ default: QRCode }) =>
      QRCode.toDataURL(url, {
        width: size * 2,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#1c1813", light: "#ffffff" },
      }).then((data) => {
        if (!cancelled) setDataUrl(data);
      })
    );
    return () => {
      cancelled = true;
    };
  }, [url, size]);

  return (
    <div
      className="flex items-center justify-center rounded-2xl bg-white p-3 ring-1 ring-ink/10"
      style={{ width: size + 24, height: size + 24 }}
    >
      {dataUrl ? (
        <Image src={dataUrl} alt={`QR code that opens ${url} on your phone`} width={size} height={size} unoptimized />
      ) : (
        <span className="text-[12px] text-ink-dim">Preparing code…</span>
      )}
    </div>
  );
}
