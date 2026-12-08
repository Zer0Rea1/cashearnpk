import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "cashearnpk",
    short_name: "cashearnpk",
    description:
      "Complete daily tasks, upload proof screenshots, and withdraw earnings via EasyPaisa, JazzCash, or bank transfer.",
    start_url: "/",
    display: "standalone",
    background_color: "#07090E",
    theme_color: "#07090E",
    icons: [
      {
        src: "/logo.webp",
        sizes: "512x512",
        type: "image/webp",
      },
      {
        src: "/logo.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
