import { useState, useEffect, useRef } from 'react';

export default function PhotoImg({ path, style, alt = '' }) {
  const [src, setSrc] = useState(null);
  const urlRef = useRef(null);

  useEffect(() => {
    if (!path) return;
    setSrc(null);
    const token = localStorage.getItem('75hard_access');
    let cancelled = false;
    fetch(`/api/photos/${path}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.blob() : null)
      .then(blob => {
        if (cancelled || !blob) return;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setSrc(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = null; }
    };
  }, [path]);

  if (!src) return null;
  return <img src={src} alt={alt} style={{ objectFit: 'cover', display: 'block', ...style }} />;
}
