import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
  robots?: string;
  schema?: object | object[];
}

export const SEOHead: React.FC<SEOProps> = ({
  title = 'Vaziro™ — Verified Home Care, Nurses, Physio, Tutors & Cooks in Delhi NCR',
  description = 'Hire pre-verified independent home caregivers, nurses, physiotherapists, home tutors, cooks, and trainers across Delhi, Noida, Gurugram. 100% Escrow milestone protection and DigiLocker ID checks.',
  keywords = 'home care Delhi, elderly caregiver Noida, home nurse Gurugram, physiotherapist at home Delhi NCR, home tutor Delhi, home cook, fitness trainer, yoga instructor, verified professionals India, Vaziro',
  canonical = 'https://vaziro.in/',
  ogType = 'website',
  ogImage = 'https://vaziro.in/videos/hero-poster-polo-natural.webp',
  robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  schema,
}) => {
  const { pathname } = useLocation();
  useEffect(() => {
    // 1. Update Document Title (mark it so AppShell's route-title fallback doesn't override)
    document.title = title;
    document.documentElement.dataset.pageTitlePath = pathname;

    // Helper to create or update meta tags
    const updateMetaTag = (attribute: string, value: string, content: string) => {
      let element = document.querySelector(`meta[${attribute}="${value}"]`) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, value);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 2. Standard Meta Tags
    updateMetaTag('name', 'description', description);
    updateMetaTag('name', 'keywords', keywords);
    updateMetaTag('name', 'title', title);
    updateMetaTag('name', 'robots', robots);

    // 3. Open Graph
    updateMetaTag('property', 'og:title', title);
    updateMetaTag('property', 'og:description', description);
    updateMetaTag('property', 'og:type', ogType);
    updateMetaTag('property', 'og:url', canonical);
    updateMetaTag('property', 'og:image', ogImage);

    // 4. Twitter Cards
    updateMetaTag('name', 'twitter:title', title);
    updateMetaTag('name', 'twitter:description', description);
    updateMetaTag('name', 'twitter:image', ogImage);
    if (canonical) updateMetaTag('name', 'twitter:url', canonical);

    // 5. Canonical Link
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (canonical) {
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', canonical);
    } else if (canonicalLink) {
      canonicalLink.remove();
    }

    // 6. Dynamic JSON-LD Schema injection
    let scriptElement: HTMLScriptElement | null = null;
    if (schema) {
      document.getElementById('page-dynamic-schema')?.remove();
      scriptElement = document.createElement('script');
      scriptElement.type = 'application/ld+json';
      scriptElement.id = 'page-dynamic-schema';
      scriptElement.text = JSON.stringify(schema);
      document.head.appendChild(scriptElement);
    }

    return () => {
      if (scriptElement && scriptElement.parentNode) {
        scriptElement.parentNode.removeChild(scriptElement);
      }
    };
  }, [title, description, keywords, canonical, ogType, ogImage, robots, schema, pathname]);

  return null;
};
