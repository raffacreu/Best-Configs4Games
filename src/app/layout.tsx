import type { Metadata } from "next";
import { Bebas_Neue, JetBrains_Mono, Outfit } from "next/font/google";
import "./globals.css";

const display = Bebas_Neue({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

const body = Outfit({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Best Configs4Games",
  description:
    "Busque um jogo, salve favoritos e receba gráficos em Desempenho, Máximo sem perder e Máximo gráfico — fontes públicas + interpretador leve.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${display.variable} ${body.variable} ${mono.variable} atmosphere antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
