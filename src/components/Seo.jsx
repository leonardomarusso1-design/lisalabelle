import { useEffect } from 'react';
import { STORE_DESCRIPTION, STORE_NAME } from '../config';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content || '');
}

/** Título, descrição, Open Graph, canonical e JSON-LD por página. */
export default function Seo({ title, description, image, type = 'website', jsonLd, noindex = false }) {
  useEffect(() => {
    const desc = description || STORE_DESCRIPTION;
    const pageTitle = title ? `${title} | ${STORE_NAME}` : `${STORE_NAME} — short tactel masculino`;
    document.title = pageTitle;

    setMeta('name', 'description', desc);
    setMeta('property', 'og:site_name', STORE_NAME);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:title', title || STORE_NAME);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'twitter:card', 'summary_large_image');
    setMeta('property', 'twitter:title', title || STORE_NAME);
    setMeta('property', 'twitter:description', desc);
    const origin = window.location.origin;
    if (image) {
      const absolute = image.startsWith('http') ? image : `${origin}${image}`;
      setMeta('property', 'og:image', absolute);
      setMeta('property', 'twitter:image', absolute);
    }
    const canonical = `${origin}${window.location.pathname}`;
    setMeta('property', 'og:url', canonical);
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonical;

    const schema = jsonLd || {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: STORE_NAME,
      description: STORE_DESCRIPTION,
    };
    let script = document.getElementById('ld-json');
    if (!script) {
      script = document.createElement('script');
      script.id = 'ld-json';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
    if (noindex) setMeta('name', 'robots', 'noindex, nofollow');
    return () => {
      if (!noindex) return;
      const robots = document.head.querySelector('meta[name="robots"]');
      if (robots?.getAttribute('content') === 'noindex, nofollow') robots.remove();
    };
  }, [title, description, image, type, jsonLd, noindex]);

  return null;
}
