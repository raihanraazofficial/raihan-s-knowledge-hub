import { useEffect } from 'react';

interface SEOHeadProps {
  title: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'product' | 'course';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  keywords?: string[];
  noIndex?: boolean;
}

const BASE_URL = 'https://raihanraaz.me';
const DEFAULT_IMAGE = `${BASE_URL}/social-preview.png`;
const SITE_NAME = 'Raihan Raaz';
const DEFAULT_DESCRIPTION = 'Raihan Raaz - AI/ML Researcher, Research Assistant at AIUB & BRACU, specializing in Electric Vehicle Research, Smart Grid, Power System Analysis. Explore courses, research publications, and digital products.';

export const SEOHead = ({
  title,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  url,
  type = 'website',
  publishedTime,
  modifiedTime,
  author = 'Raihan Raaz',
  keywords = [],
  noIndex = false,
}: SEOHeadProps) => {
  const fullTitle = title === 'Home' ? `${SITE_NAME} | AI/ML Researcher & Power Systems Engineer` : `${title} | ${SITE_NAME}`;
  const fullUrl = url ? `${BASE_URL}${url}` : BASE_URL;
  const fullImage = image?.startsWith('http') ? image : `${BASE_URL}${image}`;

  useEffect(() => {
    // Update document title
    document.title = fullTitle;

    // Helper to update or create meta tag
    const setMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attribute}="${name}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // Helper to update or create link tag
    const setLinkTag = (rel: string, href: string) => {
      let element = document.querySelector(`link[rel="${rel}"]`);
      if (!element) {
        element = document.createElement('link');
        element.setAttribute('rel', rel);
        document.head.appendChild(element);
      }
      element.setAttribute('href', href);
    };

    // Primary meta tags
    setMetaTag('description', description);
    setMetaTag('author', author);
    if (keywords.length > 0) {
      setMetaTag('keywords', keywords.join(', '));
    }

    // Robots
    setMetaTag('robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

    // Open Graph
    setMetaTag('og:type', type === 'article' ? 'article' : type === 'product' ? 'product' : 'website', true);
    setMetaTag('og:url', fullUrl, true);
    setMetaTag('og:title', fullTitle, true);
    setMetaTag('og:description', description, true);
    setMetaTag('og:image', fullImage, true);
    setMetaTag('og:image:secure_url', fullImage, true);
    setMetaTag('og:image:width', '1200', true);
    setMetaTag('og:image:height', '630', true);
    setMetaTag('og:image:alt', `${title} | Raihan Raaz`, true);
    setMetaTag('og:site_name', SITE_NAME, true);
    setMetaTag('og:locale', 'en_US', true);

    // Article specific
    if (type === 'article' && publishedTime) {
      setMetaTag('article:published_time', publishedTime, true);
      if (modifiedTime) {
        setMetaTag('article:modified_time', modifiedTime, true);
      }
      setMetaTag('article:author', author, true);
    }

    // Twitter Card
    setMetaTag('twitter:card', 'summary_large_image');
    setMetaTag('twitter:site', '@raihanraaz');
    setMetaTag('twitter:creator', '@raihanraaz');
    setMetaTag('twitter:url', fullUrl);
    setMetaTag('twitter:title', fullTitle);
    setMetaTag('twitter:description', description);
    setMetaTag('twitter:image', fullImage);
    setMetaTag('twitter:image:alt', `${title} | Raihan Raaz`);

    // Canonical URL
    setLinkTag('canonical', fullUrl);

    // Cleanup function to reset to defaults on unmount
    return () => {
      document.title = `${SITE_NAME} | AI/ML Researcher & Power Systems Engineer`;
    };
  }, [fullTitle, description, fullImage, fullUrl, type, publishedTime, modifiedTime, author, keywords, noIndex]);

  return null;
};

// Hook for programmatic SEO updates
export const useSEO = (props: SEOHeadProps) => {
  useEffect(() => {
    const cleanup = () => {
      document.title = `${SITE_NAME} | AI/ML Researcher & Power Systems Engineer`;
    };
    return cleanup;
  }, []);
};

export default SEOHead;