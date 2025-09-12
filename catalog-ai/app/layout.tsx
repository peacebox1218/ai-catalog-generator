import type { Metadata } from "next";
import { Inter, Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { clsx } from "clsx";

const inter = Inter({
  subsets: ["latin"],
  variable: '--font-inter',
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  variable: '--font-noto-sans-jp',
});

export const metadata: Metadata = {
  title: "Catalog AI - 商品カタログ自動生成",
  description: "スマホ写真とキーワードだけで、プロ品質の白抜き画像とSEOに強い商品説明文を瞬時に作成します。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className={clsx(
        inter.variable,
        notoSansJp.variable,
        'font-sans',
        'bg-background',
        'text-text-main'
      )}>
        {children}
      </body>
    </html>
  );
}
