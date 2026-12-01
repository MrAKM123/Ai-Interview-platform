import React from 'react';
import { Loader2 } from 'lucide-react';

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className = '',
  icon: Icon,
  type = 'button',
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px] gap-1.5',
    md: 'text-sm px-4 py-2 min-h-[40px] gap-2',
    lg: 'text-sm sm:text-base px-5 py-2.5 min-h-[44px] gap-2',
  };

  const variantStyles = {
    primary:
      'bg-zinc-900 hover:bg-zinc-800 text-white shadow-sm border border-zinc-900',
    secondary:
      'bg-[#EFECE6] hover:bg-[#E5E2DA] text-zinc-900 border border-[#DDD9D0]',
    outline:
      'bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-300 shadow-sm',
    ghost:
      'bg-transparent hover:bg-zinc-200/60 text-zinc-600 hover:text-zinc-900',
    danger:
      'bg-rose-700 hover:bg-rose-800 text-white border border-rose-700 shadow-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
