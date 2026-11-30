"use client";

import Link from "next/link";
import { arrangeOutfitSlots, type OutfitBoardGarment } from "@/domain/outfits";
import { useT } from "@/i18n/client";

/**
 * Vertical flat-lay outfit board (ADR 0016).
 * Stacks cropped garment photos in natural top-to-bottom body order (`tops` -> `bottoms` -> `footwear`),
 * placing `outerwear` and `accessories` in a neat side column whenever present.
 */
export function OutfitBoard({
  garments,
  compact = false,
  interactive = true,
  emptyMessage,
}: {
  garments: readonly OutfitBoardGarment[];
  compact?: boolean;
  interactive?: boolean;
  emptyMessage?: string;
}) {
  const t = useT();

  if (garments.length === 0) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-border bg-background/70 px-6 py-8 text-center text-xs text-muted">
        {emptyMessage ?? t.looks.builderEmptyPreview}
      </div>
    );
  }

  const slots = arrangeOutfitSlots(garments);
  const mainStack: { item: OutfitBoardGarment; aspect: string; label: string }[] = [];

  for (const g of slots.tops) {
    mainStack.push({ item: g, aspect: "aspect-[1/0.9]", label: t.enums.category.tops });
  }
  for (const g of slots.dresses) {
    mainStack.push({
      item: g,
      aspect: slots.tops.length > 0 ? "aspect-[1/1.05]" : "aspect-[1/1.35]",
      label: t.enums.category.skirts_dresses,
    });
  }
  for (const g of slots.bottoms) {
    mainStack.push({ item: g, aspect: "aspect-[1/1.05]", label: t.enums.category.bottoms });
  }
  for (const g of slots.footwear) {
    mainStack.push({ item: g, aspect: "aspect-[1/0.62]", label: t.enums.category.footwear });
  }

  const sideStack: { item: OutfitBoardGarment; aspect: string; label: string }[] = [];
  for (const g of slots.outerwear) {
    sideStack.push({ item: g, aspect: "aspect-[1/1.2]", label: t.enums.category.outerwear });
  }
  for (const g of slots.accessories) {
    sideStack.push({ item: g, aspect: "aspect-[1/0.85]", label: t.enums.category.accessories });
  }

  // If the outfit only has outerwear/accessories (no main body pieces), show them centered.
  if (mainStack.length === 0) {
    return (
      <div className={`flex flex-col items-center ${compact ? "gap-1.5" : "gap-2"}`}>
        {sideStack.map(({ item, aspect, label }) => (
          <div key={item.id} className={compact ? "w-4/5" : "w-3/5"}>
            <Tile item={item} aspect={aspect} label={label} compact={compact} interactive={interactive} />
          </div>
        ))}
      </div>
    );
  }

  if (!slots.hasSideColumn) {
    return (
      <div className={`flex flex-col items-center ${compact ? "gap-1.5" : "gap-2"}`}>
        {mainStack.map(({ item, aspect, label }) => (
          <div key={item.id} className={compact ? "w-4/5" : "w-[62%]"}>
            <Tile item={item} aspect={aspect} label={label} compact={compact} interactive={interactive} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-[1.15fr_0.85fr] items-start ${compact ? "gap-1.5" : "gap-2"}`}>
      <div className={`flex flex-col ${compact ? "gap-1.5" : "gap-2"}`}>
        {mainStack.map(({ item, aspect, label }) => (
          <Tile key={item.id} item={item} aspect={aspect} label={label} compact={compact} interactive={interactive} />
        ))}
      </div>
      <div className={`flex flex-col ${compact ? "gap-1.5" : "gap-2"}`}>
        {sideStack.map(({ item, aspect, label }) => (
          <Tile key={item.id} item={item} aspect={aspect} label={label} compact={compact} interactive={interactive} />
        ))}
      </div>
    </div>
  );
}

function Tile({
  item,
  aspect,
  label,
  compact,
  interactive,
}: {
  item: OutfitBoardGarment;
  aspect: string;
  label: string;
  compact: boolean;
  interactive: boolean;
}) {
  const inner = (
    <div
      className={`relative w-full overflow-hidden border border-border/80 bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${aspect} ${
        compact ? "rounded-lg" : "rounded-xl"
      }`}
    >
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
        <img
          src={item.imageUrl}
          alt={item.title}
          loading="lazy"
          className="size-full object-contain p-1"
        />
      ) : (
        <div className="flex size-full items-center justify-center px-2 text-center text-[10px] text-muted">
          {item.title}
        </div>
      )}
      {!compact && (
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-md bg-surface/90 px-1.5 py-0.5 text-[9px] font-medium text-muted backdrop-blur-xs">
          {label}
        </span>
      )}
    </div>
  );

  if (!interactive) return inner;
  return (
    <Link href={`/closet/${item.id}`} title={item.title} className="block active:opacity-80">
      {inner}
    </Link>
  );
}
