import React from "react";

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  onRetry,
  className = "",
}) => {
  if (!message) return null;

  return (
    <div
      className={`rounded-lg bg-red-50 border border-red-200 p-4 text-red-700 text-sm flex items-start justify-between ${className}`}
      role="alert"
    >
      <div className="flex items-center space-x-2">
        <svg
          className="w-5 h-5 text-red-500 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="ml-4 font-semibold text-red-700 hover:text-red-900 underline text-xs shrink-0 cursor-pointer"
        >
          Try again
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
