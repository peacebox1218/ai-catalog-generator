"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { FiCamera, FiX } from 'react-icons/fi';
import { MARKETPLACE_CONFIG } from '@/lib/marketplaces';

interface InputFormProps {
  onSubmit: (formData: FormData) => void;
  error: string | null;
}

const MARKETPLACES = ["メルカリ", "eBay", "Amazon", "楽天"];
const LANGUAGES = ["日本語", "英語"];

const InputForm: React.FC<InputFormProps> = ({ onSubmit, error }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [keywords, setKeywords] = useState<string>('');
  const [marketplace, setMarketplace] = useState<string>('メルカリ');
  const [language, setLanguage] = useState<string>('日本語');
  const [additionalFields, setAdditionalFields] = useState<{ [key: string]: string }>({});

  // Reset additional fields when marketplace changes
  useEffect(() => {
    const fields = MARKETPLACE_CONFIG[marketplace];
    const initialValues: { [key: string]: string } = {};
    if (fields) {
      fields.forEach(field => {
        initialValues[field.id] = field.type === 'select' && field.options ? field.options[0] : '';
      });
    }
    setAdditionalFields(initialValues);
  }, [marketplace]);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files);
      if (files.length + newFiles.length > 10) {
        alert('写真は10枚までアップロードできます。');
        return;
      }
      setFiles(prevFiles => [...prevFiles, ...newFiles].slice(0, 10));
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleAdditionalFieldChange = (id: string, value: string) => {
    setAdditionalFields(prev => ({ ...prev, [id]: value }));
  };

  const isFormValid = files.length > 0 && keywords.trim() !== '' &&
    (MARKETPLACE_CONFIG[marketplace] || []).every(field =>
        !field.required || (additionalFields[field.id] && additionalFields[field.id].trim() !== '')
    );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFormValid) return;

    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });
    const keywordList = keywords.split(/[\s,、]+/).filter(kw => kw.trim() !== '');
    formData.append('keywords', JSON.stringify(keywordList));
    formData.append('marketplace', marketplace);
    formData.append('language', language);
    formData.append('generateScene', JSON.stringify(false));
    formData.append('category', 'その他');
    formData.append('toneAndManner', '');

    // Add additional fields to formData
    Object.entries(additionalFields).forEach(([key, value]) => {
      formData.append(key, value);
    });

    onSubmit(formData);
  };

  const renderAdditionalFields = () => {
    const fields = MARKETPLACE_CONFIG[marketplace];
    if (!fields || fields.length === 0) return null;

    return (
      <div className="space-y-4">
        {fields.map(field => (
          <div key={field.id}>
            <label htmlFor={field.id} className="block text-sm font-medium text-text-main mb-2">
              {field.label} {field.required && <span className="text-red-500">*</span>}
            </label>
            {field.type === 'select' ? (
              <select
                id={field.id}
                value={additionalFields[field.id] || ''}
                onChange={(e) => handleAdditionalFieldChange(field.id, e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
                required={field.required}
              >
                {field.options?.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea
                id={field.id}
                value={additionalFields[field.id] || ''}
                onChange={(e) => handleAdditionalFieldChange(field.id, e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
                rows={3}
                placeholder={field.placeholder}
                required={field.required}
              />
            ) : (
              <input
                id={field.id}
                type={field.type}
                value={additionalFields[field.id] || ''}
                onChange={(e) => handleAdditionalFieldChange(field.id, e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
                placeholder={field.placeholder}
                required={field.required}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full p-6 sm:p-8 bg-component rounded-lg shadow-md">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-text-main mb-2">商品の写真 (最大10枚)</label>
          <div
            className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-gray-300 rounded-md cursor-pointer transition-colors hover:bg-gray-50"
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            <FiCamera className="w-10 h-10 text-gray-400" />
            <p className="mt-2 text-sm text-center text-text-sub">カメラで撮影するか、写真を選択</p>
            {/* 'capture' attribute encourages camera use on mobile */}
            <input id="file-upload" type="file" multiple accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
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
          <label htmlFor="keywords" className="block text-sm font-medium text-text-main mb-2">キーワード</label>
          <textarea
            id="keywords"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary"
            rows={3}
            placeholder="例: Apple, iPhone 13 Pro, 256GB, SIMフリー, 本体, 美品"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="marketplace" className="block text-sm font-medium text-text-main mb-2">販売先</label>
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
            <label htmlFor="language" className="block text-sm font-medium text-text-main mb-2">出力言語</label>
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

        {renderAdditionalFields()}

        {error && <p className="text-red-500 text-sm animate-pulse">{error}</p>}

        <button
          type="submit"
          disabled={!isFormValid}
          className="w-full bg-primary text-white py-3 px-4 rounded-md font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 ease-in-out transform hover:scale-105 disabled:scale-100"
        >
          実行
        </button>
      </form>
    </div>
  );
};

export default InputForm;
