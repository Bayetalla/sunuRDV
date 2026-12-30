import React, { useEffect, useState } from 'react';
import { getInitials, getSafeImageUrl } from '../../utils/bookingUtils';

interface SafeAvatarProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackClassName?: string;
}

/**
 * Affiche une image sécurisée avec fallback initiales sans boucle d'erreur
 * si l'URL externe (ex. Unsplash) est inaccessible ou invalide.
 */
export const SafeAvatar: React.FC<SafeAvatarProps> = ({
  src,
  alt,
  className = 'w-10 h-10 rounded-full object-cover',
  fallbackClassName = 'bg-emerald-600/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-bold text-xs',
}) => {
  const safeSrc = getSafeImageUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [safeSrc]);

  if (!safeSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} ${fallbackClassName} flex items-center justify-center select-none shrink-0`}
      >
        <span>{getInitials(alt)}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
