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
function getPrompt(keywords: string[], marketplace: string, language: string): string {
  const basePrompt = `
あなたはプロのECサイト向けコピーライター兼マーケティング担当者です。
提供された商品画像とキーワードを基に、消費者の購買意欲を掻き立てる魅力的な商品カタログ情報を生成してください。
入力情報だけでは不足する場合、Webで情報を補完し、その情報源のURLを必ず sourceURL フィールドに記載してください。`;

  const marketplaceInstructions: { [key: string]: string } = {
    Amazon: `
# 指示
- Amazonの規約とSEOを意識し、以下のJSON形式で出力してください。
- タイトルは重要なキーワードを前半に含め、最大50文字で作成してください。
-箇条書き(bullets)は5個作成し、商品の利点を具体的に説明してください。
- 検索キーワード(searchTerms)は、顧客が検索しそうな単語を5つ以上設定してください。
- 説明(description)では、<b> <br> タグを使用して読みやすくしてください。

# 出力形式 (JSON)
\`\`\`json
{
  "title": "string",
  "bullets": "string[]",
  "description": "string",
  "searchTerms": "string[]",
  "sourceURL": "string | null"
}
\`\`\``,
    楽天: `
# 指示
- 楽天市場の賑やかな雰囲気に合わせ、以下のJSON形式で出力してください。
- タイトルは【】やキャッチーな言葉を使い、最大60文字で作成してください。
- PC用キャッチコピー(catchCopyPC)とモバイル用キャッチコピー(catchCopyMobile)をそれぞれ作成してください。
- 商品説明(description)は、「■」や「◆」を使い、絵文字も交えて楽しく装飾してください。

# 出力形式 (JSON)
\`\`\`json
{
  "title": "string",
  "catchCopyPC": "string",
  "catchCopyMobile": "string",
  "description": "string",
  "sourceURL": "string | null"
}
\`\`\``,
    メルカリ: `
# 指示
- メルカリユーザーに親しみやすさを感じさせるように、以下のJSON形式で出力してください。
- **入力情報から読み取れない情報（使用回数、動作確認状況など）は絶対に含めないでください。**
- タイトルには【美品】【新品】など商品の状態がわかる言葉を入れてください。
- 箇条書き(bullets)は5個作成し、商品の利点を具体的に説明してください。
- 商品の状態(condition)は、「新品、未使用」「目立った傷や汚れなし」などから選択してください。
- 説明(description)は、丁寧な言葉遣いで、絵文字を効果的に使用してください。
- 検索キーワード(searchTerms)は、顧客が検索しそうな単語を5つ以上設定してください。

# 出力形式 (JSON)
\`\`\`json
{
  "title": "string",
  "bullets": "string[]",
  "description": "string",
  "condition": "string",
  "searchTerms": "string[]",
  "sourceURL": "string | null"
}
\`\`\``,
    eBay: `
# 指示
- Create a listing for an international audience on eBay. Output in the following JSON format.
- The title should be concise and keyword-rich, up to 80 characters.
- Item specifics (itemSpecifics) must include 'Brand', 'Color', and other relevant details.
- The description should be clear and detailed, using simple HTML like <b> and <br>.

# Output Format (JSON)
\`\`\`json
{
  "title": "string",
  "description": "string",
  "itemSpecifics": {
    "Brand": "string",
    "Color": "string",
    "Type": "string"
  },
  "sourceURL": "string | null"
}
\`\`\``,
  };

  const languageInstructions: { [key: string]: string } = {
    日本語: `# 言語: 日本語`,
    英語: `# Language: English`,
  };

  // Use a fallback for marketplace to avoid errors if the marketplace is not found.
  const selectedMarketplaceInstruction = marketplaceInstructions[marketplace] || marketplaceInstructions['Amazon'];
  const selectedLanguageInstruction = languageInstructions[language] || languageInstructions['日本語'];

  return `
${basePrompt}

# 入力情報
- 訴求キーワード: ${keywords.join(', ')}
- 対象マーケットプレイス: ${marketplace}

${selectedLanguageInstruction}
${selectedMarketplaceInstruction}
  `;
}


export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const images = formData.getAll('images') as File[];
    const keywords = JSON.parse(formData.get('keywords') as string) as string[];
    const marketplace = formData.get('marketplace') as string;
    const language = formData.get('language') as string;

    // The 'generateScene' feature is removed from the UI. We force it to false.
    const generateScene = false;
    // The 'category' and 'toneAndManner' are removed. We can use default/empty values.
    const category = formData.get('category') as string || 'その他'; // Fallback category
    formData.get('toneAndManner'); // Empty string

    if (!images || images.length === 0 || !keywords || keywords.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const textPrompt = getPrompt(keywords, marketplace, language);

    const results = [];
    for (const image of images) {
      const imageBuffer = Buffer.from(await image.arrayBuffer());
      const imageMimeType = image.type;
      let finalImageUrl;

      if (generateScene) {
        // Generate a scene with Imagen
        const imageGenPrompt = `A high-quality, realistic photograph of the product in a natural lifestyle setting. The setting should be directly related to the product's category '${category}' and its keywords '${keywords.join(', ')}'. The image should be well-lit, visually appealing, and evoke a sense of desire in the potential customer. Avoid plain or abstract backgrounds.`;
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
      const result = await generativeModel.generateContent({
        contents: [{ role: 'user', parts: [{ text: textPrompt }, imagePart] }],
      });
      const response = result.response;
      if (!response.candidates?.[0]?.content?.parts?.[0]) {
          throw new Error("Invalid response structure from Gemini API.");
      }
      const responseText = response.candidates[0].content.parts.map(part => part.text).join("");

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
