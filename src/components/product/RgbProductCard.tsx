import Image from "next/image";
import Link from "next/link";
import { Product, rgbVideo, rgbImage } from "@/data/products";
import { formatPrice } from "@/lib/utils";

export default function RgbProductCard({ product }: { product: Product }) {
  const video = rgbVideo(product);

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="relative aspect-square overflow-hidden bg-night-card mb-5">
        {video ? (
          <video
            src={video}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          />
        ) : (
          <Image
            src={rgbImage(product)}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-night/80 backdrop-blur-sm border border-gold-soft/40 px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-gold-soft animate-pulse" />
          <span className="text-[10px] tracking-[0.2em] uppercase font-medium text-gold-soft">
            RGBCW
          </span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-night/80 backdrop-blur-sm py-3.5 text-center translate-y-full group-hover:translate-y-0 transition-transform duration-500">
          <span className="text-[11px] tracking-[0.24em] uppercase font-medium text-warm-white">
            View Details
          </span>
        </div>
      </div>

      <h3 className="font-serif text-[21px] font-light text-warm-white mb-2 leading-snug group-hover:text-gold-soft transition-colors duration-300">
        {product.name}
      </h3>
      <p className="text-[11px] tracking-[0.22em] uppercase font-normal text-warm-dim mb-2.5">
        {product.material}
      </p>
      <p className="text-[15px] font-normal text-gold-soft">{formatPrice(product.price)}</p>
    </Link>
  );
}
