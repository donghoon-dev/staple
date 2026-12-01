"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { useT } from "@/i18n/client";
import { deleteGarmentAction } from "../actions";

/** Two-step delete (no browser confirm dialog): first tap arms, second tap deletes. */
export function DeleteGarment({ id, outfitCount = 0 }: { id: string; outfitCount?: number }) {
  const t = useT();
  const [armed, setArmed] = useState(false);
  return (
    <form action={deleteGarmentAction} className="space-y-2.5">
      <input type="hidden" name="id" value={id} />
      {armed ? (
        <>
          {outfitCount > 0 && (
            <p className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
              {t.garment.deleteOutfitWarning(outfitCount)}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setArmed(false)}
              className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold"
            >
              {t.garment.keep}
            </button>
            <ConfirmButton />
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setArmed(true)}
          className="min-h-12 w-full rounded-xl border border-border text-sm font-medium text-red-700 dark:text-red-300"
        >
          {t.garment.delete}
        </button>
      )}
    </form>
  );
}

function ConfirmButton() {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 rounded-xl bg-red-700 text-sm font-semibold text-white disabled:opacity-50"
    >
      {pending ? t.garment.deleting : t.garment.deleteForGood}
    </button>
  );
}
