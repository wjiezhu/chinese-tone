import React from 'react';
import { Language } from '../types';

interface Props {
  currentLang: Language;
  onSelect: (lang: Language) => void;
}

const LanguageSelector: React.FC<Props> = ({ currentLang, onSelect }) => {
  return (
    <div className="flex justify-center space-x-2 mb-6">
      {(Object.keys(Language) as Array<keyof typeof Language>).map((key) => (
        <button
          key={key}
          onClick={() => onSelect(Language[key])}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 
            ${currentLang === Language[key] 
              ? 'bg-indigo-600 text-white shadow-lg scale-105' 
              : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}`}
        >
          {key}
        </button>
      ))}
    </div>
  );
};

export default LanguageSelector;