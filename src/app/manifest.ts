import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Staple — Wardrobe Director",
    short_name: "Staple",
    description:
      "Master the fundamentals first: catalog your closet, check purchases before you buy, and fill timeless wardrobe gaps.",
    id: "/",
    start_url: "/closet",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f4ee",
    theme_color: "#1c1b19",
    categories: ["lifestyle", "shopping", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Add Garment", short_name: "Add", url: "/add" },
      { name: "Buy or Pass", short_name: "Check", url: "/check" },
    ],
  };
}
