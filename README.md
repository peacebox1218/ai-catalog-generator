# Catalog AI - 商品カタログ自動生成アプリ

スマホで撮った写真と数個のキーワードを入力するだけで、プロ品質の白抜き画像とSEOに最適化された商品説明文を瞬時に入手できるシングルページのWebアプリケーションです。

## ✨ 主な機能

- **画像アップロード**: ドラッグ＆ドロップ対応のインターフェースで、最大10枚の画像をアップロードできます。
- **AIによる画像処理**: [Cloudinary](https://cloudinary.com/) APIを利用し、以下の処理を自動で行います。
  - 背景除去
  - 最適な中央トリミング
  - 自動品質調整
  - 自動色調補正
- **AIによるテキスト生成**: [Google Gemini 2.5 Flash](https://aistudio.google.com/) のマルチモーダル機能を利用し、画像とキーワードから以下のテキストを生成します。
  - SEOに最適化された商品タイトル
  - 箇条書き形式の商品特徴
  - 魅力的な商品説明文
  - 検索で有効なタグリスト
- **結果の編集とコピー**: 生成されたテキストはすべて編集可能で、ワンクリックでクリップボードにコピーできます。
- **レスポンシブデザイン**: PCでもスマートフォンでも快適に利用できます。

## 🛠️ 技術スタック

- **フレームワーク**: Next.js (App Router)
- **言語**: TypeScript
- **UI**: React, Tailwind CSS
- **画像処理**: Cloudinary API
- **AIモデル**: Google Gemini 2.5 Flash API
- **ホスティング**: Vercel

## 📂 ファイル構成

```
.
├── app/
│   ├── api/generate/route.ts   # バックエンドAPIエンドポイント
│   ├── globals.css             # グローバルCSS
│   ├── layout.tsx              # ルートレイアウト
│   └── page.tsx                # メインページコンポーネント
├── components/
│   ├── InputForm.tsx           # 入力フォームコンポーネント
│   ├── LoadingSpinner.tsx      # ローディングスピナー
│   └── ResultDisplay.tsx       # 結果表示コンポーネント
├── lib/
│   ├── cloudinary.ts           # Cloudinary SDKの初期化
│   └── gemini.ts               # Gemini SDKの初期化
├── public/
│   └── ...                     # public assets
├── .env.local.example          # 環境変数のテンプレート
├── next.config.ts              # Next.js設定ファイル
├── package.json
└── tailwind.config.ts          # Tailwind CSS設定ファイル
```

## 🚀 セットアップ方法

### 1. リポジトリをクローン

```bash
git clone https://github.com/your-username/catalog-ai.git
cd catalog-ai
```

### 2. 依存関係をインストール

```bash
npm install
```

### 3. 環境変数を設定

`.env.local.example` ファイルをコピーして `.env.local` という名前のファイルを作成します。

```bash
cp .env.local.example .env.local
```

次に、`.env.local` ファイルを開き、以下のAPIキーを設定します。

```
# Google AI Studio (Gemini API)
# https://aistudio.google.com/app/apikey
GOOGLE_API_KEY=YOUR_GOOGLE_API_KEY

# Cloudinary
# https://cloudinary.com/console
CLOUDINARY_CLOUD_NAME=YOUR_CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY=YOUR_CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET=YOUR_CLOUDINARY_API_SECRET
```

### 4. 開発サーバーを起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開くと、アプリケーションが表示されます。

## 🌐 Vercelへのデプロイ

1.  GitHubリポジトリをVercelにインポートします。
2.  プロジェクト設定で、以下の環境変数を設定します。
    - `GOOGLE_API_KEY`
    - `CLOUDINARY_CLOUD_NAME`
    - `CLOUDINARY_API_KEY`
    - `CLOUDINARY_API_SECRET`
3.  「Deploy」ボタンをクリックすると、デプロイが開始されます。
