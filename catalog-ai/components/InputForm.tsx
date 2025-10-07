"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { WithContext as ReactTags, Tag } from 'react-tag-input';
import { FiUploadCloud, FiX } from 'react-icons/fi';

interface InputFormProps {
  onSubmit: (formData: FormData) => void;
  error: string | null;
}

const CATEGORIES = ["アパレル", "アクセサリー", "雑貨", "ガジェット"];
const MARKETPLACES = ["Amazon", "楽天", "メルカリ", "eBay"];
const LANGUAGES = ["日本語", "英語"];

const KeyCodes = {
  comma: 188,
  enter: 13,
};

const delimiters = [KeyCodes.comma, KeyCodes.enter];

const InputForm: React.FC<InputFormProps> = ({ onSubmit, error }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [category, setCategory] = useState<string>('');
  const [tags, setTags] = useState<Tag[]>([]);
  const [marketplace, setMarketplace] = useState<string>('Amazon');
  const [language, setLanguage] = useState<string>('日本語');
  const [generateScene, setGenerateScene] = useState<boolean>(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files);
      if (files.length + newFiles.length > 10) {
        alert('画像は最大10枚までアップロードできます。');
        return;
      }
      setFiles(prevFiles => [...prevFiles, ...newFiles].slice(0, 10));
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.files) {
      const newFiles = Array.from(event.dataTransfer.files).filter(file => file.type.startsWith('image/'));
      if (files.length + newFiles.length > 10) {
        alert('画像は最大10枚までアップロードできます。');
        return;
      }
      setFiles(prevFiles => [...prevFiles, ...newFiles].slice(0, 10));
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleDeleteTag = (i: number) => {
    setTags(tags.filter((tag, index) => index !== i));
  };

  const handleAddTag = (tag: Tag) => {
    if (tags.length < 10) {
      setTags([...tags, { ...tag, className: 'bg-primary text-white px-3 py-1 rounded-full text-sm flex items-center gap-2' }]);
    } else {
      alert('キーワードは最大10個まで入力できます。');
    }
  };

  const isFormValid = files.length > 0 && category !== '' && tags.length > 0;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFormValid) return;

    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });
    formData.append('category', category);
    formData.append('keywords', JSON.stringify(tags.map(tag => tag.text)));
    formData.append('marketplace', marketplace);
    formData.append('language', language);
    formData.append('generateScene', JSON.stringify(generateScene));
    const toneAndManner = (event.target as HTMLFormElement).toneAndManner.value;
    formData.append('toneAndManner', toneAndManner);
    onSubmit(formData);
  };

  return (
    <div className="w-full p-6 sm:p-8 bg-component rounded-lg shadow-md">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-text-main mb-2">商品画像 (最大10枚)</label>
          <div
            className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-gray-300 rounded-md cursor-pointer transition-colors hover:bg-gray-50"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            <FiUploadCloud className="w-10 h-10 text-gray-400" />
            <p className="mt-2 text-sm text-center text-text-sub">クリックまたはドラッグ＆ドロップで画像を追加</p>
            <input id="file-upload" type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
          </div>
          {files.length > 0 && (
            <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
              {files.map((file, index) => (
                <div key={index} className="relative group">
                  <Image
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    width={96}
                    height={96}
                    className="w-full h-24 object-cover rounded-md"
                  />
                  <button type="button" onClick={() => removeFile(index)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    <FiX />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="category" className="block text-sm font-medium text-text-main mb-2">カテゴリ</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
          >
            <option value="" disabled>カテゴリを選択してください</option>
            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="marketplace" className="block text-sm font-medium text-text-main mb-2">主な販売場所</label>
            <select
              id="marketplace"
              value={marketplace}
              onChange={(e) => setMarketplace(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
            >
              {MARKETPLACES.map(mp => <option key={mp} value={mp}>{mp}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-text-main mb-2">言語</label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
            >
              {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="keywords" className="block text-sm font-medium text-text-main mb-2">商品の特徴を表すキーワード (3〜10個)</label>
          <div className="bg-white p-1 border border-gray-300 rounded-md shadow-sm">
            <ReactTags
              tags={tags}
              delimiters={delimiters}
              handleDelete={handleDeleteTag}
              handleAddition={handleAddTag}
              inputFieldPosition="inline"
              placeholder="キーワードを入力してEnter"
              allowDragDrop={false}
              classNames={{
                tags: 'flex flex-wrap gap-2 p-1',
                tagInput: 'flex-1',
                tagInputField: 'w-full p-1 border-none focus:ring-0',
                selected: 'flex flex-wrap gap-2',
                tag: 'bg-primary text-white px-3 py-1 rounded-full text-sm flex items-center gap-2',
                remove: 'text-white hover:text-gray-200 cursor-pointer',
              }}
            />
          </div>
        </div>

        <div>
          <label htmlFor="toneAndManner" className="block text-sm font-medium text-text-main mb-2">
            トーン&マナー
            <span className="ml-2 text-xs text-text-sub">（任意）</span>
          </label>
          <textarea
            id="toneAndManner"
            name="toneAndManner"
            rows={3}
            className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
            placeholder="例: 若者向けに、フレンドリーで少し絵文字を使いながら。&#10;プレゼントとして贈られることを想定し、高級感を演出。&#10;30代女性向けに、丁寧で落ち着いたトーンで。"
          />
        </div>

        <div>
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={generateScene}
              onChange={(e) => setGenerateScene(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <span className="text-sm font-medium text-text-main">
              商品の利用シーン画像を生成する (試験的)
            </span>
          </label>
        </div>

        {error && <p className="text-red-500 text-sm animate-pulse">{error}</p>}

        <button
          type="submit"
          disabled={!isFormValid}
          className="w-full bg-primary text-white py-3 px-4 rounded-md font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 ease-in-out transform hover:scale-105 disabled:scale-100"
        >
          商品カタログをAIで生成する
        </button>
      </form>
    </div>
  );
};

export default InputForm;
