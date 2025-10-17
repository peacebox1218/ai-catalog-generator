"use client";

import React, { useState } from 'react';
import { FiClipboard, FiCheck } from 'react-icons/fi';

const CopyButton: React.FC<{ textToCopy: string }> = ({ textToCopy }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }, (err) => {
      console.error('Could not copy text: ', err);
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

export default CopyButton;