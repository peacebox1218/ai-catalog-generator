"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ResultData } from '@/app/page';
import { FiArrowLeft, FiArrowRight, FiClipboard, FiCheck, FiDownload } from 'react-icons/fi';

interface ResultDisplayProps {
  results: ResultData[];
  onReset: () => void;
}

const CopyButton: React.FC<{ textToCopy: string, isHtml?: boolean }> = ({ textToCopy, isHtml = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (isHtml) {
      const blob = new Blob([textToCopy], { type: 'text/html' });
      const clipboardItem = new ClipboardItem({ 'text/html': blob });
      navigator.clipboard.write([clipboardItem]).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    } else {
      navigator.clipboard.writeText(textToCopy).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="p-2 text-gray-500 hover:bg-gray-100 rounded-md"
      aria-label={isHtml ? "Copy HTML" : "Copy to clipboard"}
    >
      {copied ? <FiCheck className="text-green-500" /> : <FiClipboard />}
    </button>
  );
};


const ResultDisplay: React.FC<ResultDisplayProps> = ({ results, onReset }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [title, setTitle] = useState('');
  const [bullets, setBullets] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [descriptionView, setDescriptionView] = useState<'raw' | 'html'>('raw');

  const currentResult = results[currentIndex];

  useEffect(() => {
    if (currentResult) {
      setTitle(currentResult.title);
      setBullets(currentResult.bullets.join('\n'));
      setDescription(currentResult.description);
      setTags(currentResult.tags.join(', '));
    }
  }, [currentResult]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
  };

  if (!currentResult) {
    return <div>結果の読み込みに失敗しました。</div>;
  }

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-text-main">生成が完了しました！</h2>
          {results.length > 1 && (
            <p className="text-sm text-text-sub">{`${currentIndex + 1} / ${results.length}件の結果`}</p>
          )}
        </div>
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
        <div className="relative w-full h-96">
          <Image
            src={currentResult.imageUrl}
            alt="Generated product"
            fill
            style={{ objectFit: 'contain' }}
            className="rounded-md"
          />
        </div>
        <a
          href={currentResult.imageUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <FiDownload />
          画像をダウンロード
        </a>
        {results.length > 1 && (
          <div className="mt-4 flex justify-between">
            <button
              onClick={handlePrev}
              className="flex items-center gap-2 rounded-md bg-gray-200 px-4 py-2 text-sm font-semibold text-text-main hover:bg-gray-300"
            >
              <FiArrowLeft />
              前の結果
            </button>
            <button
              onClick={handleNext}
              className="flex items-center gap-2 rounded-md bg-gray-200 px-4 py-2 text-sm font-semibold text-text-main hover:bg-gray-300"
            >
              次の結果
              <FiArrowRight />
            </button>
          </div>
        )}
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
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm font-semibold text-text-main">商品説明文</label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setDescriptionView('raw')}
                className={`text-sm font-medium px-2 py-1 rounded-md ${descriptionView === 'raw' ? 'bg-primary text-white' : 'bg-gray-200 text-text-sub'}`}
              >
                テキスト
              </button>
              <button
                onClick={() => setDescriptionView('html')}
                className={`text-sm font-medium px-2 py-1 rounded-md ${descriptionView === 'html' ? 'bg-primary text-white' : 'bg-gray-200 text-text-sub'}`}
              >
                HTML
              </button>
            </div>
          </div>
          <div className="flex items-start">
            {descriptionView === 'raw' ? (
              <div className="flex items-center w-full">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
                  rows={6}
                />
                <CopyButton textToCopy={description} />
              </div>
            ) : (
              <div className="relative w-full">
                <div
                  className="w-full p-2 border border-gray-300 rounded-md bg-gray-50 h-auto min-h-[120px]"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
                <div className="absolute top-1 right-1">
                  <CopyButton textToCopy={description} isHtml={true} />
                </div>
              </div>
            )}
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
