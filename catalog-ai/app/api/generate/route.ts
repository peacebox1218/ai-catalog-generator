import { NextRequest, NextResponse } from 'next/server';
import cloudinary from '@/lib/cloudinary';
import { generativeModel } from '@/lib/gemini';
import { GoogleAuth } from 'google-auth-library';

type CloudinaryTransformation = {
  width?: number;
  height?: number;
  crop?: string;
  gravity?: string;
  quality?: string;
  effect?: string;
  [key: string]: string | number | undefined;
};

// Refactored helper function to upload a file buffer to Cloudinary with transformations
function uploadImageToCloudinary(buffer: Buffer, fileName: string, transformation: CloudinaryTransformation[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'catalog-ai',
        public_id: `generated/${fileName.split('.')[0]}-${Date.now()}`,
        transformation: transformation
      },
      (error, result) => {
        if (error) { return reject(error); }
        if (result) { resolve(result.secure_url); }
        else { reject(new Error('Cloudinary upload result is undefined.')); }
      }
    );
    uploadStream.end(buffer);
  });
}

// Helper function to generate a scene using Imagen with proper authentication
async function generateSceneWithImagen(imageBuffer: Buffer, prompt: string): Promise<Buffer> {
  const projectId = process.env.GCP_PROJECT_ID;
  const location = process.env.GCP_LOCATION;

  if (!projectId || !location) {
    throw new Error("GCP_PROJECT_ID and GCP_LOCATION environment variables must be set.");
  }

  const auth = new GoogleAuth({
    scopes: 'https://www.googleapis.com/auth/cloud-platform'
  });
  const client = await auth.getClient();
  const accessToken = (await client.getAccessToken())?.token;

  if (!accessToken) {
    throw new Error("Failed to obtain GCP access token.");
  }

  const url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/imagegeneration@006:predict`;

  const requestBody = {
    instances: [
      {
        prompt: prompt,
        image: {
          bytesBase64Encoded: imageBuffer.toString('base64')
        },
      }
    ],
    parameters: {
      editConfig: {
        "editMode": "product-image"
      }
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error("Imagen API Error:", errorBody);
    throw new Error(`Imagen API request failed with status ${response.status}`);
  }

  const data = await response.json();
  if (!data.predictions || !data.predictions[0] || !data.predictions[0].bytesBase64Encoded) {
    console.error("Invalid response from Imagen API:", data);
    throw new Error("Invalid response structure from Imagen API.");
  }
  const generatedImageBase64 = data.predictions[0].bytesBase64Encoded;

  return Buffer.from(generatedImageBase64, 'base64');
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

// Helper function to generate a dynamic prompt
function getPrompt(category: string, keywords: string[], marketplace: string, language: string, generateScene: boolean, toneAndManner: string): string {
  let basePrompt = `
あなたはプロのECサイト向けコピーライター兼マーケティング担当者です。
提供された商品画像、カテゴリ、キーワードを基に、消費者の購買意欲を掻き立てる魅力的な商品カタログ情報を生成してください。`;

  if (generateScene) {
    basePrompt += `

# 追加指示
- 商品が実際に使われているリアルなシーンを想像させる背景を画像に追加してください。
- 例えば、商品が「マグカップ」なら、カフェのテーブルやオフィスのデスクに置かれているような情景を描写してください。
- 生成する画像は、自然で魅力的なものにしてください。`;
  }

  const marketplaceInstructions: { [key: string]: string } = {
    Amazon: `
- タイトルはAmazonのSEOを意識し、重要なキーワードを前半に含めてください。文字数は最大50文字程度。
- 箇条書きポイントは5個生成してください。それぞれのポイントが商品のメリットを具体的に示すようにしてください。
- 商品説明は、Amazonのガイドラインに沿ったHTMLタグ（<b>, <br>）を適宜使用して、読みやすく構成してください。`,
    楽天: `
- タイトルは【】やキャッチーな言葉を使い、楽天の検索で目立つように工夫してください。文字数は最大60文字程度。
- 箇条書きは「■」や「◆」などの記号を使って装飾し、視覚的にアピールしてください。
- 商品説明は、楽天のユーザー層を意識し、少し賑やかで親しみやすいトーンで記述してください。`,
    メルカリ: `
- タイトルは「【美品】」や「【新品未使用】」など、商品の状態を示す言葉を入れると効果的です。
- 商品説明は、購入を検討している人への語りかけるような、丁寧で親しみやすい文章を心がけてください。絵文字の使用も効果的です。
- ハッシュタグは、メルカリの検索でよく使われるニッチなキーワードも含めて、10個以上設定してください。`,
    eBay: `
- Title: Create a concise and keyword-rich title for eBay's search algorithm. Maximum 80 characters.
- Bullets: Generate 5 bullet points highlighting key features and benefits for an international audience.
- Description: Write a clear and detailed description. Use simple HTML tags like <b> and <br> for readability. Be mindful of an international audience; avoid slang or culturally specific references.`,
  };

  const languageInstructions: { [key: string]: string } = {
    日本語: `
# 出力形式
応答は必ず以下のキーを持つJSON形式で、日本語で返してください。値にはMarkdownなどを含めないでください。
{
  "title": "string",
  "bullets": "string[]",
  "description": "string",
  "tags": "string[]"
}`,
    英語: `
# Output Format
Your response must be in JSON format with the following keys. Please respond in English. Do not include Markdown.
{
  "title": "string",
  "bullets": "string[]",
  "description": "string",
  "tags": "string[]"
}`,
  };

  const selectedMarketplaceInstruction = marketplaceInstructions[marketplace] || '';
  const selectedLanguageInstruction = languageInstructions[language] || languageInstructions['日本語'];
  const toneAndMannerInstruction = toneAndManner ? `
# トーン&マナー
${toneAndManner}
` : '';

  return `
${basePrompt}

# 入力情報
- 商品カテゴリ: ${category}
- 訴求キーワード: ${keywords.join(', ')}
- 対象マーケットプレイス: ${marketplace}
${toneAndMannerInstruction}
# 指示
${selectedMarketplaceInstruction}
${selectedLanguageInstruction}
  `;
}


export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const images = formData.getAll('images') as File[];
    const category = formData.get('category') as string;
    const keywords = JSON.parse(formData.get('keywords') as string) as string[];
    const marketplace = formData.get('marketplace') as string;
    const language = formData.get('language') as string;
    const generateScene = JSON.parse(formData.get('generateScene') as string) as boolean;
    const toneAndManner = formData.get('toneAndManner') as string;

    if (!images || images.length === 0 || !category || !keywords || keywords.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const textPrompt = getPrompt(category, keywords, marketplace, language, generateScene, toneAndManner);

    const results = [];
    for (const image of images) {
      const imageBuffer = Buffer.from(await image.arrayBuffer());
      const imageMimeType = image.type;
      let finalImageUrl;

      if (generateScene) {
        // Generate a scene with Imagen
        const imageGenPrompt = `A high-quality, realistic photograph of the product placed in a lifestyle setting related to '${category}'. The background should be visually appealing and relevant to the product's use.`;
        const generatedImageBuffer = await generateSceneWithImagen(imageBuffer, imageGenPrompt);
        const standardTransformations: CloudinaryTransformation[] = [
            { width: 1024, height: 1024, crop: "fill", gravity: "auto" },
            { quality: "auto" },
            { effect: "auto_color" }
        ];
        finalImageUrl = await uploadImageToCloudinary(generatedImageBuffer, `scene_${image.name}`, standardTransformations);
      } else {
        // Just remove background using Cloudinary
        const bgRemovalTransformations: CloudinaryTransformation[] = [
          { width: 1024, height: 1024, crop: "fill", gravity: "auto" },
          { quality: "auto" },
          { effect: "auto_color" },
          { effect: "background_removal" }
        ];
        finalImageUrl = await uploadImageToCloudinary(imageBuffer, `bg_removed_${image.name}`, bgRemovalTransformations);
      }

      // 2. Text Generation (Gemini)
      const imagePart = await urlToGoogleGenerativeAIPart(finalImageUrl, imageMimeType);
      const result = await generativeModel.generateContent([textPrompt, imagePart]);
      const responseText = result.response.text();

      // AIの応答からJSONブロックを堅牢に抽出する
      let jsonText = '';
      const markdownMatch = responseText.match(/```json\n([\s\S]*?)\n```/);
      if (markdownMatch && markdownMatch[1]) {
        jsonText = markdownMatch[1];
      } else {
        const jsonMatch = responseText.match(/{[\s\S]*}/);
        if (jsonMatch && jsonMatch[0]) {
          jsonText = jsonMatch[0];
        } else {
          console.error("No valid JSON found in the API response for image " + image.name, responseText);
          // この画像のエラーをスキップして次に進むか、ここでエラーを返すか
          // 今回はスキップし、結果には含めない
          continue;
        }
      }

      try {
        const generatedData = JSON.parse(jsonText.trim());
        results.push({
          imageUrl: finalImageUrl,
          ...generatedData,
        });
      } catch (e: unknown) {
        console.error("Failed to parse JSON for image " + image.name, jsonText, e);
        // パースエラーの場合もスキップ
        continue;
      }
    }

    if (results.length === 0) {
      return NextResponse.json({ error: 'Failed to generate catalog for any image.', details: 'No valid response from AI.' }, { status: 500 });
    }

    return NextResponse.json(results, { status: 200 });

  } catch (error) {
    console.error('Error generating catalog:', error);
    let errorMessage = 'An unknown error occurred.';
    if (error instanceof Error) {
        errorMessage = error.message;
    }
    return NextResponse.json({ error: 'Failed to generate catalog.', details: errorMessage }, { status: 500 });
  }
}

    if (results.length === 0) {
      return NextResponse.json({ error: 'Failed to generate catalog for any image.', details: 'No valid response from AI.' }, { status: 500 });
    }

    return NextResponse.json(results, { status: 200 });

  } catch (error) {
    console.error('Error generating catalog:', error);
    let errorMessage = 'An unknown error occurred.';
    if (error instanceof Error) {
        errorMessage = error.message;
    }
    return NextResponse.json({ error: 'Failed to generate catalog.', details: errorMessage }, { status: 500 });
  }
}
