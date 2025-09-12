"use client";

import React, { useState, useEffect } from 'react';
import { ResultData } from '@/app/page';
import { FiArrowLeft, FiClipboard, FiCheck, FiDownload } from 'react-icons/fi';

interface ResultDisplayProps {
  result: ResultData;
  onReset: () => void;
}

const CopyButton: React.FC<{ textToCopy: string }> = ({ textToCopy }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="p-2 text-gray-500 hover:bg-gray-100 rounded-md"
      aria-label="Copy to clipboard"
    >
      {copied ? <FiCheck className="text-green-500" /> : <FiClipboard />}
    </button>
  );
};


const ResultDisplay: React.FC<ResultDisplayProps> = ({ result, onReset }) => {
  const [title, setTitle] = useState(result.title);
  const [bullets, setBullets] = useState(result.bullets.join('\n'));
  const [description, setDescription] = useState(result.description);
  const [tags, setTags] = useState(result.tags.join(', '));

  useEffect(() => {
    setTitle(result.title);
    setBullets(result.bullets.join('\n'));
    setDescription(result.description);
    setTags(result.tags.join(', '));
  }, [result]);

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-text-main">生成が完了しました！</h2>
        <button
          onClick={onReset}
          className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <FiArrowLeft />
          最初からやり直す
        </button>
      </div>

      {/* Generated Image Section */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">生成画像</h3>
        <div className="flex justify-center items-center p-4 border rounded-md">
           <img src={result.imageUrl} alt="Generated product" className="max-w-full h-auto max-h-96 rounded-md" />
        </div>
        <a
          href={result.imageUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <FiDownload />
          画像をダウンロード
        </a>
      </div>

      {/* Generated Text Section */}
      <div className="space-y-6">
        {/* Title */}
        <div>
          <label className="block text-sm font-semibold text-text-main mb-1">商品タイトル</label>
          <div className="flex items-center">
            <textarea
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary resize-none"
              rows={1}
            />
            <CopyButton textToCopy={title} />
          </div>
        </div>

        {/* Bullets */}
        <div>
          <label className="block text-sm font-semibold text-text-main mb-1">箇条書き特徴</label>
          <div className="flex items-center">
            <textarea
              value={bullets}
              onChange={(e) => setBullets(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
              rows={4}
            />
            <CopyButton textToCopy={bullets} />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-semibold text-text-main mb-1">商品説明文</label>
          <div className="flex items-center">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
              rows={6}
            />
            <CopyButton textToCopy={description} />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-semibold text-text-main mb-1">検索タグ</label>
          <div className="flex items-center">
            <textarea
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
              rows={2}
            />
            <CopyButton textToCopy={tags} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultDisplay;
