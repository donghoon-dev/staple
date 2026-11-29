import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AddGarmentForm } from "./add-garment-form";

export const metadata: Metadata = { title: "Add Garment" };

export default function AddPage() {
  return (
    <>
      <PageHeader
        eyebrow="Closet ingestion"
        title="Add a garment"
        description="One photo plus an optional note. You'll only tap to fix tags that look off."
      />
      <AddGarmentForm />
    </>
  );
}
