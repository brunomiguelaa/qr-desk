import React from 'react';

const BrandLogo = ({ compact = false, theme = 'dark', size = 'md', className = '' }) => {
  const sizes = {
    sm: { box: 'w-8 h-8 rounded-lg', svg: 'w-5 h-5', title: 'text-base', sub: 'text-[10px]' },
    md: { box: 'w-10 h-10 rounded-xl', svg: 'w-6 h-6', title: 'text-xl', sub: 'text-[11px]' },
    lg: { box: 'w-12 h-12 rounded-2xl', svg: 'w-7 h-7', title: 'text-2xl', sub: 'text-xs' }
  };

  const s = sizes[size] || sizes.md;
  const titleColor = theme === 'light' ? 'text-slate-900' : 'text-white';
  const accentColor = theme === 'light' ? 'text-indigo-600' : 'text-indigo-400';
  const subColor = theme === 'light' ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${s.box} bg-gradient-to-br from-indigo-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 flex-shrink-0`}
        aria-hidden="true"
      >
        <svg className={s.svg} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="white" strokeWidth="2" />
          <rect x="5.5" y="5.5" width="2" height="2" rx="0.4" fill="white" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="white" strokeWidth="2" />
          <rect x="16.5" y="5.5" width="2" height="2" rx="0.4" fill="white" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="white" strokeWidth="2" />
          <rect x="5.5" y="16.5" width="2" height="2" rx="0.4" fill="white" />
          <rect x="14" y="14" width="2.8" height="2.8" rx="0.6" fill="#E0E7FF" />
          <rect x="18.2" y="14" width="2.8" height="2.8" rx="0.6" fill="white" />
          <rect x="14" y="18.2" width="2.8" height="2.8" rx="0.6" fill="white" />
          <rect x="18.2" y="18.2" width="2.8" height="2.8" rx="0.6" fill="#A5B4FC" />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-tight text-left">
          <span className={`${s.title} font-black tracking-tight ${titleColor}`}>
            QR<span className={accentColor}>Desk</span>
          </span>
          <span className={`${s.sub} font-semibold uppercase tracking-widest ${subColor}`}>
            Service Desk
          </span>
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
