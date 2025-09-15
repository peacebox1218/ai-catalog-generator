import { NextRequest, NextResponse } from 'next/server';
import cloudinary from '@/lib/cloudinary';
import { generativeModel } from '@/lib/gemini';

// Helper function to upload a file buffer to Cloudinary
function uploadImageToCloudinary(buffer: Buffer, fileName: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'catalog-ai',
        public_id: fileName.split('.')[0],
        // Transformations as per requirements
        transformation: [
          { effect: "background_removal" },
          { width: 1024, height: 1024, crop: "fill", gravity: "auto" },
          { quality: "auto" },
          { effect: "auto_color" }
        ]
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        if (result) {
          resolve(result.secure_url);
        } else {
          reject(new Error('Cloudinary upload result is undefined.'));
        }
      }
    );
    uploadStream.end(buffer);
  });
}

async function urlToGoogleGenerativeAIPart(url: string, mimeType: string) {
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    return {
        inlineData: {
          data: Buffer.from(buffer).toString("base64"),
          mimeType
        },
    };
}


export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const images = formData.getAll('images') as File[];
    const category = formData.get('category') as string;
    const keywords = JSON.parse(formData.get('keywords') as string) as string[];

    if (!images || images.length === 0 || !category || !keywords || keywords.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Image Processing (Cloudinary)
    // Note: The current implementation uses only the *first* uploaded image to generate the catalog.
    // This is a sensible default for an MVP, as a single product catalog is generated.
    const firstImage = images[0];
    const imageBuffer = Buffer.from(await firstImage.arrayBuffer());
    const imageUrl = await uploadImageToCloudinary(imageBuffer, firstImage.name);
    const imageMimeType = firstImage.type;

    // 2. Text Generation (Gemini)
    const imagePart = await urlToGoogleGenerativeAIPart(imageUrl, imageMimeType);

    const prompt = `
      あなたはプロのECサイト向けコピーライター兼マーケティング担当者です。
      提供された商品画像、カテゴリ、キーワードを基に、消費者の購買意欲を掻き立てる魅力的な商品カタログ情報を生成してください。

      # 入力情報
      - 商品カテゴリ: ${category}
      - 訴求キーワード: ${keywords.join(', ')}

      # 出力形式
      応答は必ず以下のキーを持つJSON形式で、日本語で返してください。値にはMarkdownなどを含めないでください。
      {
        "title": "string", // SEOに強く、商品の魅力が伝わる30文字程度のタイトル
        "bullets": "string[]", // 商品の主要な特徴やメリットを箇条書きで3〜5個
        "description": "string", // 商品の背景やストーリー、利用シーンなどを想像させる150〜200文字程度の説明文
        "tags": "string[]" // SEOやサイト内検索で有効なハッシュタグを10〜15個
      }
    `;

    const result = await generativeModel.generateContent([prompt, imagePart]);
    const responseText = result.response.text();

    // AIの応答からJSONブロックを堅牢に抽出する
    let jsonText = '';
    // まず、マークダウンのJSONブロックを探す
    const markdownMatch = responseText.match(/```json\n([\s\S]*?)\n```/);
    if (markdownMatch && markdownMatch[1]) {
      jsonText = markdownMatch[1];
    } else {
      // マークダウンがない場合、最初に見つかったJSONオブジェクトを探す
      const jsonMatch = responseText.match(/{[\s\S]*}/);
      if (jsonMatch && jsonMatch[0]) {
        jsonText = jsonMatch[0];
      } else {
        // JSONが見つからない場合はエラーを投げる
        console.error("No valid JSON found in the API response:", responseText);
        throw new Error('AIからの応答に有効なJSONが含まれていませんでした。');
      }
    }

    const generatedData = JSON.parse(jsonText.trim());

    // 3. Combine and Respond
    const finalResponse = {
      imageUrl: imageUrl,
      ...generatedData,
    };

    return NextResponse.json(finalResponse, { status: 200 });

  } catch (error) {
    console.error('Error generating catalog:', error);
    let errorMessage = 'An unknown error occurred.';
    if (error instanceof Error) {
        errorMessage = error.message;
    }
    return NextResponse.json({ error: 'Failed to generate catalog.', details: errorMessage }, { status: 500 });
  }
}
