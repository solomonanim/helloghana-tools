export interface FontOption {
  label: string;
  value: string;
  category: "sans" | "serif" | "display" | "mono";
}

export const FONT_LIBRARY: FontOption[] = [
  { label: "Inter", value: "var(--font-inter), Inter, sans-serif", category: "sans" },
  { label: "Roboto", value: "var(--font-roboto), Roboto, sans-serif", category: "sans" },
  { label: "Open Sans", value: "var(--font-open-sans), 'Open Sans', sans-serif", category: "sans" },
  { label: "Lato", value: "var(--font-lato), Lato, sans-serif", category: "sans" },
  { label: "Poppins", value: "var(--font-poppins), Poppins, sans-serif", category: "sans" },
  { label: "Montserrat", value: "var(--font-montserrat), Montserrat, sans-serif", category: "display" },
  { label: "Playfair Display", value: "var(--font-playfair), 'Playfair Display', serif", category: "serif" },
  { label: "Merriweather", value: "var(--font-merriweather), Merriweather, serif", category: "serif" },
  { label: "JetBrains Mono", value: "var(--font-jetbrains-mono), 'JetBrains Mono', monospace", category: "mono" },
  { label: "Arial", value: "Arial, sans-serif", category: "sans" },
  { label: "Times New Roman", value: "'Times New Roman', serif", category: "serif" },
  { label: "Georgia", value: "Georgia, serif", category: "serif" },
  { label: "Verdana", value: "Verdana, sans-serif", category: "sans" },
  { label: "Courier New", value: "'Courier New', monospace", category: "mono" },
];
