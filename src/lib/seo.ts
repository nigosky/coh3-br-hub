import { useEffect } from 'react';
import { SITE_TITLE } from './constants';

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function usePageSeo(pageTitle: string, description: string): void {
  useEffect(() => {
    const fullTitle = pageTitle ? `${pageTitle} — ${SITE_TITLE}` : SITE_TITLE;
    document.title = fullTitle;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
  }, [pageTitle, description]);
}
