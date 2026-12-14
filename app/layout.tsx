import type { Metadata } from "next";
import { Archivo, Archivo_Black, Atkinson_Hyperlegible_Next, Cinzel } from "next/font/google";
import { ThemeProvider } from "@/src/shared/view/providers/theme-provider";

import "./globals.css";

// Same type as the app: Archivo (UI), Atkinson Hyperlegible Next (reading text),
// Cinzel (titles on cover paintings), Archivo Black (the "C_" logo).
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" });
const archivoBlack = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-archivo-black", display: "swap" });
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", display: "swap" });
const cinzel = Cinzel({ subsets: ["latin"], weight: ["700"], variable: "--font-cinzel", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Cognix",
    template: "%s | Cognix",
  },
  description:
    "Estude para o ENEM, a OAB e Medicina com questões reais, plano da semana e análise do seu desempenho. Entre na sua conta Cognix.",
};

// Runs before React hydration to avoid flash of wrong theme
const ANTI_FOUC = `(function(){try{var t=localStorage.getItem('cognix_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`h-full scroll-smooth ${archivo.variable} ${archivoBlack.variable} ${atkinson.variable} ${cinzel.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTI_FOUC }} />
      </head>
      <body className="min-h-full overflow-x-hidden bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
