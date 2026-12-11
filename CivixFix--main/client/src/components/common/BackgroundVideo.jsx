import React, { useRef, useEffect, useState } from 'react';

export const BackgroundVideo = ({ 
  src, 
  fallbackSrc, 
  poster, 
  className = "", 
  overlay = "bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" 
}) => {
  const videoRef = useRef(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(e => {
        console.log("Autoplay prevented:", e);
      });
    }
  }, []);

  const handleError = () => {
    if (!hasError && fallbackSrc) {
      setHasError(true);
      if (videoRef.current) {
        videoRef.current.src = fallbackSrc;
        videoRef.current.play().catch(e => console.log("Fallback autoplay prevented:", e));
      }
    }
  };

  return (
    <div className={`absolute inset-0 w-full h-full overflow-hidden ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        poster={poster}
        onError={handleError}
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src={src} type="video/mp4" />
        {fallbackSrc && !hasError && <source src={fallbackSrc} type="video/mp4" />}
      </video>
      {/* Overlay to ensure text readability */}
      {overlay && <div className={`absolute inset-0 ${overlay}`}></div>}
    </div>
  );
};
