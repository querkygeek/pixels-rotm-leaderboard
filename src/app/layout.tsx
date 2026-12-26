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
    var saved = localStorage.getItem('pixels-theme');
    var theme = saved === 'dark' ? 'dark' : 'light';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    document.documentElement.classList.remove('dark');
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
      className={`${lora.variable} ${nunitoSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-[100dvh] flex flex-col selection:bg-[#E55B3C]/20 selection:text-[#1F1D1A] dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}
