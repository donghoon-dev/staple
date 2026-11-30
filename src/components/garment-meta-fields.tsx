"use client";

import { useId } from "react";
import { useT } from "@/i18n/client";

const inputCls =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base placeholder:text-muted focus:border-foreground focus:outline-none";

/** Optional garment metadata: price (exact or quick range), purchase date (native calendar), and note. */
export function GarmentMetaFields({
  price,
  purchasedOn,
  memo,
  memoHelp,
  onPriceChange,
  onPurchasedOnChange,
  onMemoChange,
}: {
  price: string;
  purchasedOn: string;
  memo: string;
  memoHelp?: string;
  onPriceChange: (v: string) => void;
  onPurchasedOnChange: (v: string) => void;
  onMemoChange: (v: string) => void;
}) {
  const t = useT();
  const G = t.garment;
  const purchasedOnId = useId();

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">{G.priceLabel}</span>
          <input
            type="text"
            value={price}
            onChange={(e) => onPriceChange(e.target.value)}
            maxLength={40}
            placeholder={G.pricePlaceholder}
            className={inputCls}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {G.priceChips.map((chip) => {
            const on = price.trim() === chip;
            return (
              <button
                key={chip}
                type="button"
                aria-pressed={on}
                onClick={() => onPriceChange(on ? "" : chip)}
                className={`min-h-8 rounded-full border px-2.5 text-xs font-medium ${
                  on ? "border-foreground bg-foreground text-background" : "border-border text-muted"
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor={purchasedOnId} className="text-sm font-medium">
            {G.purchasedOnLabel}
          </label>
          {purchasedOn && (
            <button
              type="button"
              onClick={() => onPurchasedOnChange("")}
              className="text-xs text-muted underline-offset-4 hover:underline"
            >
              {G.clearDate}
            </button>
          )}
        </div>
        <input
          id={purchasedOnId}
          type="date"
          value={purchasedOn}
          onChange={(e) => onPurchasedOnChange(e.target.value)}
          className={inputCls}
        />
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">{G.memo}</span>
        <textarea
          rows={2}
          value={memo}
          onChange={(e) => onMemoChange(e.target.value)}
          maxLength={1000}
          placeholder={G.memoPlaceholder}
          className={`${inputCls} resize-none`}
        />
        {memoHelp && <span className="mt-1 block text-xs text-muted">{memoHelp}</span>}
      </label>
    </div>
  );
}
