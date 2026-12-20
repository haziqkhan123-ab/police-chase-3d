import { useEffect } from 'react';

interface PageMetaProps {
  title: string;
  description: string;
  canonicalPath?: string;
}

/**
 * Updates per-route document title, meta description, OpenGraph, Twitter, and canonical link.
 */
export function PageMeta({ title, description, canonicalPath }: PageMetaProps) {
  useEffect(() => {
    document.title = title;

    const setMeta = (selector: string, content: string, attr: 'name' | 'property') => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        const keyMatch = selector.match(/="([^"]+)"/);
        if (keyMatch) el.setAttribute(attr, keyMatch[1]);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    setMeta('meta[name="description"]', description, 'name');
    setMeta('meta[property="og:title"]', title, 'property');
    setMeta('meta[property="og:description"]', description, 'property');
    setMeta('meta[name="twitter:title"]', title, 'name');
    setMeta('meta[name="twitter:description"]', description, 'name');

    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${canonicalPath ?? window.location.pathname}`;
      setMeta('meta[property="og:url"]', url, 'property');

      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = url;
    }
  }, [title, description, canonicalPath]);

  return null;
}
