import type { Metadata } from "next";
import { JetBrains_Mono, Lora, Nunito_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Ranger of the Month | Pixels Club, NIT Agartala",
  description:
    "Live Ranger of the Month and Buira of the Month leaderboard for Pixels Club, NIT Agartala.",
};

const themeInitScript = `
(function() {
  try {
    document.documentElement.classList.add('dark');
    localStorage.setItem('pixels-theme', 'dark');
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${lora.variable} ${nunitoSans.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-[100dvh] flex flex-col bg-[#12101A] text-[#F8F5EF] selection:bg-[#E55B3C]/25 selection:text-white">
        {children}
      </body>
    </html>
  );
}
