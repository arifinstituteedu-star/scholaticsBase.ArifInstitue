import React, { useState, useEffect } from 'react';

/**
 * Preloads an array or single URL of images into browser memory.
 * Resolves true when all images load or fail (prevents hanging skeleton UI).
 */
export const preloadImages = (urls) => {
  const urlArray = Array.isArray(urls) ? urls : [urls];
  const promises = urlArray
    .filter((url) => typeof url === 'string' && url.trim().length > 0)
    .map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.src = src;
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
        })
    );
  return Promise.all(promises);
};

/**
 * Custom CSS-Based Shimmer Skeleton element
 * Works with or without external npm dependencies
 */
export function BaseSkeleton({
  width = '100%',
  height = '20px',
  borderRadius = '8px',
  circle = false,
  style = {},
  className = '',
  count = 1,
}) {
  const items = Array.from({ length: count });

  return (
    <>
      {items.map((_, index) => (
        <span
          key={index}
          className={`skeleton-shimmer ${className}`}
          style={{
            width,
            height,
            borderRadius: circle ? '50%' : borderRadius,
            marginBottom: count > 1 && index < count - 1 ? '8px' : style.marginBottom,
            ...style,
          }}
        />
      ))}
    </>
  );
}

/**
 * SkeletonWrapper for consistent container padding & styling
 */
export function SkeletonWrapper({ children }) {
  return <div className="skeleton-container-wrapper">{children}</div>;
}

/**
 * Card Grid Skeleton - For Admin/Teacher/Student dashboards
 */
export function CardSkeleton({ count = 4, height = 140 }) {
  return (
    <SkeletonWrapper>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', width: '100%' }}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            style={{
              background: '#ffffff',
              padding: '20px',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
              <BaseSkeleton circle width="46px" height="46px" />
              <div style={{ flex: 1 }}>
                <BaseSkeleton width="60%" height="18px" />
                <BaseSkeleton width="40%" height="14px" style={{ marginTop: 6 }} />
              </div>
            </div>
            <BaseSkeleton height={`${height - 80}px`} />
          </div>
        ))}
      </div>
    </SkeletonWrapper>
  );
}

/**
 * Table Skeleton - For Exam Results, Fee Records, Routines, and Lists
 */
export function TableSkeleton({ rows = 5, columns = 4 }) {
  return (
    <SkeletonWrapper>
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #e2e8f0',
          width: '100%',
          overflowX: 'auto',
        }}
      >
        <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', paddingBottom: '12px', borderBottom: '2px solid #f1f5f9' }}>
          {Array.from({ length: columns }).map((_, colIdx) => (
            <BaseSkeleton key={colIdx} style={{ flex: 1 }} height="24px" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} style={{ display: 'flex', gap: '16px', marginBottom: '14px', alignItems: 'center' }}>
            {Array.from({ length: columns }).map((_, colIdx) => (
              <BaseSkeleton key={colIdx} style={{ flex: 1 }} height="20px" />
            ))}
          </div>
        ))}
      </div>
    </SkeletonWrapper>
  );
}

/**
 * Portal Route Skeleton - Seamless substitute for ProtectedRoute loading screens
 */
export function PortalSkeleton({ message = 'Loading application portal...' }) {
  return (
    <SkeletonWrapper>
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          padding: '20px',
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            width: '100%',
            background: '#ffffff',
            borderRadius: '20px',
            padding: '36px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
            textAlign: 'center',
          }}
        >
          <div style={{ margin: '0 auto 20px auto', width: '64px', height: '64px' }}>
            <BaseSkeleton circle width="64px" height="64px" />
          </div>
          <BaseSkeleton width="70%" height="24px" style={{ margin: '0 auto 12px auto' }} />
          <BaseSkeleton width="90%" height="16px" count={2} style={{ marginTop: '8px' }} />
          <p style={{ color: '#64748b', fontSize: '13.5px', marginTop: '20px', fontWeight: 500 }}>
            {message}
          </p>
        </div>
      </div>
    </SkeletonWrapper>
  );
}

/**
 * ImageWithSkeleton - Drop-in replacement for <img> tags with automated image Skeleton loader
 */
export function ImageWithSkeleton({
  src,
  alt = '',
  width,
  height,
  borderRadius = '8px',
  style = {},
  className = '',
  objectFit = 'cover',
  fallbackText = '',
  ...props
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!src) {
      setError(true);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    setError(false);

    let isMounted = true;
    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (isMounted) setLoaded(true);
    };
    img.onerror = () => {
      if (isMounted) {
        setError(true);
        setLoaded(true);
      }
    };

    return () => {
      isMounted = false;
    };
  }, [src]);

  const containerStyle = {
    position: 'relative',
    display: 'inline-block',
    width: width || '100%',
    height: height || '100%',
    borderRadius,
    overflow: 'hidden',
    ...style,
  };

  return (
    <SkeletonWrapper>
      <div style={containerStyle} className={`img-skeleton-wrapper ${className}`}>
        {!loaded && (
          <BaseSkeleton
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              borderRadius,
            }}
          />
        )}
        {src && !error && (
          <img
            src={src}
            alt={alt}
            style={{
              width: '100%',
              height: '100%',
              objectFit,
              borderRadius,
              opacity: loaded ? 1 : 0,
              transition: 'opacity 0.3s ease-in-out',
              display: 'block',
            }}
            {...props}
          />
        )}
        {error && (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '14px',
              borderRadius,
            }}
          >
            {fallbackText || alt?.charAt(0)?.toUpperCase() || '📷'}
          </div>
        )}
      </div>
    </SkeletonWrapper>
  );
}

export const SkeletonBox = ({ width = '100%', height = '16px', borderRadius = '8px', style = {}, className = '' }) => (
  <BaseSkeleton width={width} height={height} borderRadius={borderRadius} style={style} className={className} />
);

export const SkeletonText = ({ lines = 2, width = '100%', height = '14px', gap = '8px', style = {} }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap, ...style }}>
    {Array.from({ length: lines }).map((_, idx) => (
      <BaseSkeleton
        key={idx}
        width={idx === lines - 1 && lines > 1 ? '72%' : width}
        height={height}
        borderRadius="6px"
      />
    ))}
  </div>
);

export const SkeletonAvatar = ({ size = 44, style = {} }) => (
  <BaseSkeleton circle width={`${size}px`} height={`${size}px`} style={{ flexShrink: 0, ...style }} />
);

export const SkeletonButton = ({ width = '120px', height = '36px', borderRadius = '10px', style = {} }) => (
  <BaseSkeleton width={width} height={height} borderRadius={borderRadius} style={style} />
);

export const SkeletonStatCard = () => (
  <div
    style={{
      background: '#ffffff',
      borderRadius: '14px',
      padding: '16px',
      border: '1px solid #e2e8f0',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    }}
  >
    <SkeletonAvatar size={42} />
    <div style={{ flex: 1 }}>
      <SkeletonBox width="55%" height="12px" />
      <SkeletonBox width="40%" height="22px" style={{ marginTop: 8 }} />
    </div>
  </div>
);

export const SkeletonCard = ({ height = 140 }) => (
  <div
    style={{
      background: '#ffffff',
      padding: '18px',
      borderRadius: '16px',
      border: '1px solid #e2e8f0',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      minHeight: `${height}px`,
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <SkeletonBox width="90px" height="22px" borderRadius="999px" />
      <div style={{ display: 'flex', gap: '6px' }}>
        <SkeletonBox width="28px" height="28px" borderRadius="8px" />
        <SkeletonBox width="28px" height="28px" borderRadius="8px" />
      </div>
    </div>
    <SkeletonBox width="70%" height="20px" />
    <SkeletonText lines={2} height="13px" />
    <SkeletonButton width="100%" height="36px" borderRadius="10px" style={{ marginTop: 'auto' }} />
  </div>
);

export const SkeletonTable = ({ rows = 5, columns = 5 }) => (
  <TableSkeleton rows={rows} columns={columns} />
);

export const SkeletonList = ({ rows = 5 }) => (
  <SkeletonWrapper>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <SkeletonAvatar size={40} />
          <div style={{ flex: 1 }}>
            <SkeletonBox width="45%" height="15px" />
            <SkeletonBox width="30%" height="12px" style={{ marginTop: 6 }} />
          </div>
          <SkeletonButton width="110px" height="32px" borderRadius="8px" />
        </div>
      ))}
    </div>
  </SkeletonWrapper>
);

export const SkeletonForm = ({ fields = 4 }) => (
  <SkeletonWrapper>
    <div style={{ background: '#ffffff', borderRadius: '16px', padding: '20px', border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
      {Array.from({ length: fields }).map((_, idx) => (
        <div key={idx}>
          <SkeletonBox width="45%" height="12px" style={{ marginBottom: 8 }} />
          <SkeletonBox width="100%" height="38px" borderRadius="10px" />
        </div>
      ))}
    </div>
  </SkeletonWrapper>
);

export const SkeletonDashboard = () => (
  <SkeletonWrapper>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
        {Array.from({ length: 4 }).map((_, idx) => (
          <SkeletonStatCard key={idx} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        {Array.from({ length: 3 }).map((_, idx) => (
          <SkeletonCard key={idx} height={170} />
        ))}
      </div>
    </div>
  </SkeletonWrapper>
);

export const ExamDirectorySkeleton = ({ count = 4 }) => (
  <SkeletonWrapper>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} height={190} />
      ))}
    </div>
  </SkeletonWrapper>
);

export const StudentRosterSkeleton = ({ count = 6 }) => (
  <SkeletonWrapper>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '14px 16px',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <SkeletonAvatar size={44} />
          <div style={{ flex: 1 }}>
            <SkeletonBox width="65%" height="15px" />
            <SkeletonBox width="45%" height="12px" style={{ marginTop: 6 }} />
          </div>
        </div>
      ))}
    </div>
  </SkeletonWrapper>
);

export default {
  preloadImages,
  BaseSkeleton,
  SkeletonWrapper,
  SkeletonBox,
  SkeletonText,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonStatCard,
  SkeletonCard,
  SkeletonTable,
  SkeletonList,
  SkeletonForm,
  SkeletonDashboard,
  ExamDirectorySkeleton,
  StudentRosterSkeleton,
  CardSkeleton,
  TableSkeleton,
  PortalSkeleton,
  ImageWithSkeleton,
};
