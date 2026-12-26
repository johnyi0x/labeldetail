"use client";

import { useState } from "react";

type CardImageProps = {
  src: string | null;
  fallback?: string | null;
  alt: string;
  className?: string;
};

export function CardImage({ src, fallback, alt, className }: CardImageProps) {
  const [current, setCurrent] = useState(src);

  if (!current) {
    return <div className={`card-image-fallback ${className ?? ""}`}>No image</div>;
  }

  return (
    // Remote card CDNs are used directly so the site does not store image files.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => {
        if (fallback && current !== fallback) setCurrent(fallback);
      }}
    />
  );
}
