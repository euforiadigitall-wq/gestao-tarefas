import type { MetadataRoute } from "next";

// Ícone e nome quando a página é adicionada à tela de início (Android e outros).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EuforIA Tarefas",
    short_name: "Tarefas",
    start_url: "/hoje",
    display: "standalone",
    background_color: "#f4f0eb",
    theme_color: "#f4f0eb",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
