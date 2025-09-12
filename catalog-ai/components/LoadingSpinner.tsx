import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      <p className="mt-4 text-lg text-text-sub">
        AIが最適なカタログを生成中です...
      </p>
    </div>
  );
};

export default LoadingSpinner;
