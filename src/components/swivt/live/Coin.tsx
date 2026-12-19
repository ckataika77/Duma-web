import type { KitchenCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { initials } from "./kit";

/** Logos drawn in white, which need a dark background to be seen. */
const darkLogos = ["amaryllis-hotel"];
export const logoBack = (slug: string) => (darkLogos.includes(slug) ? "bg-[#3d1a5b]" : "bg-white");

/** A restaurant's logo on a coin, or its initials. */
export function Coin({
  kitchen,
  className,
}: {
  kitchen: Pick<KitchenCard, "slug" | "name" | "logo_url">;
  className: string;
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full",
        kitchen.logo_url ? logoBack(kitchen.slug) : "bg-muted font-semibold",
        className,
      )}
    >
      {kitchen.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={kitchen.logo_url} alt="" className="size-full object-contain p-1" />
      ) : (
        initials(kitchen.name)
      )}
    </span>
  );
}
