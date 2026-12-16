import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://semiculine.github.io",
  base: "/my-portfolio",
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
