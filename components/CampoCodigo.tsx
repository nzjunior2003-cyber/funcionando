import React, { useState } from 'react';
import { inputClasses } from './formCommon';

// Campo do código de acesso da Seção, com o "olhinho" para ver o que foi digitado.
export const CampoCodigo: React.FC<{
    valor: string;
    onChange: (v: string) => void;
    onEnter?: () => void;
    autoFocus?: boolean;
}> = ({ valor, onChange, onEnter, autoFocus }) => {
    const [visivel, setVisivel] = useState(false);
    return (
        <div className="relative">
            <input
                type={visivel ? 'text' : 'password'}
                value={valor}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && onEnter) onEnter(); }}
                className={`${inputClasses} pr-12`}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                autoFocus={autoFocus}
            />
            <button
                type="button"
                onClick={() => setVisivel(v => !v)}
                aria-label={visivel ? 'Ocultar código' : 'Mostrar código'}
                title={visivel ? 'Ocultar código' : 'Mostrar código'}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100"
            >
                {visivel ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                )}
            </button>
        </div>
    );
};
