import { useState } from 'react';
import { Plane } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  fallbackTitle?: string;
}

export function MediaFrame({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-[16/9]',
  fallbackTitle,
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E3A8A] text-white/90 px-6 text-center ${aspectClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Plane className="w-8 h-8 mb-3 opacity-80" strokeWidth={1.5} />
        <p className="text-sm font-medium tracking-tight">{fallbackTitle ?? alt}</p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#E2E8F0] ${aspectClassName} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
