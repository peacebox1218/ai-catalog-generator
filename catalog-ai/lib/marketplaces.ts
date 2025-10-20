export interface MarketplaceField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  placeholder?: string;
  required?: boolean;
}

export const MARKETPLACE_CONFIG: { [key: string]: MarketplaceField[] } = {
  "メルカリ": [
    {
      id: 'condition',
      label: '商品の状態',
      type: 'select',
      required: true,
      options: [
        '新品、未使用',
        '未使用に近い',
        '目立った傷や汚れなし',
        'やや傷や汚れあり',
        '傷や汚れあり',
        '全体的に状態が悪い',
      ],
    },
  ],
  "Amazon": [
    {
        id: 'brand',
        label: 'ブランド',
        type: 'text',
        placeholder: '例: Apple, Sony',
        required: false,
    },
    {
        id: 'bulletPointsHint',
        label: '箇条書きのヒント',
        type: 'textarea',
        placeholder: '商品の特にアピールしたい点などを入力してください。\n例: ・大容量バッテリー\n・24時間以内に発送',
        required: false,
    }
  ],
  "楽天": [],
  "eBay": [],
};