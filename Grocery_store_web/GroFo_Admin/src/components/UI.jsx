import React from 'react';
import { motion } from 'framer-motion';

export const Button = ({ children, className = '', variant = 'primary', ...props }) => {
  const variants = {
    primary: 'bg-primary-500 hover:bg-primary-600 text-white shadow-strong',
    secondary: 'bg-slate-100 hover:bg-slate-200 text-slate-900',
    outline: 'border-2 border-primary-500 text-primary-500 hover:bg-primary-50',
    ghost: 'text-slate-500 hover:text-primary-600 hover:bg-primary-50',
  };

  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      className={`px-6 py-3 rounded-2xl font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
};

export const Input = ({ label, error, className = '', ...props }) => {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && <label className="text-sm font-semibold text-slate-700 ml-1">{label}</label>}
      <input
        className={`bg-white border-2 border-slate-100 rounded-2xl px-5 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-primary-500/50 focus:ring-4 focus:ring-primary-500/10 transition-all ${
          error ? 'border-red-500 ring-red-500/10' : ''
        }`}
        {...props}
      />
      {error && <span className="text-xs font-medium text-red-500 ml-1">{error}</span>}
    </div>
  );
};

export const Select = ({ label, options, error, className = '', ...props }) => {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && <label className="text-sm font-semibold text-slate-700 ml-1">{label}</label>}
      <div className="relative">
        <select
          className={`w-full bg-white border-2 border-slate-100 rounded-2xl px-5 py-3 text-slate-900 focus:outline-none focus:border-primary-500/50 focus:ring-4 focus:ring-primary-500/10 transition-all appearance-none ${
            error ? 'border-red-500 ring-red-500/10' : ''
          }`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
        </div>
      </div>
      {error && <span className="text-xs font-medium text-red-500 ml-1">{error}</span>}
    </div>
  );
};

export const Card = ({ children, className = '' }) => {
  return (
    <div className={`bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-soft ${className}`}>
      {children}
    </div>
  );
};

