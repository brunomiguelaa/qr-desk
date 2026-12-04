import React from 'react';

const LoadingSpinner = ({ size = 'md', text = 'Carregando...', className = '' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`
        ${sizeClasses[size]} 
        border-4 border-slate-700 border-t-indigo-500 
        rounded-full animate-spin
      `} />
      {text && (
        <p className="mt-2 text-sm text-slate-400 animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;