import { supabase } from '@/integrations/supabase/client';

// Ping Google when content changes for faster indexing
export const pingSearchEngines = async () => {
  try {
    const { data, error } = await supabase.functions.invoke('ping-google');
    if (error) {
      console.error('Failed to ping search engines:', error);
      return false;
    }
    console.log('Search engines pinged:', data);
    return true;
  } catch (err) {
    console.error('Error pinging search engines:', err);
    return false;
  }
};

// Generate structured data for different content types
export const generateArticleSchema = (article: {
  title: string;
  description: string;
  image?: string;
  author: string;
  publishedAt: string;
  updatedAt?: string;
  url: string;
}) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: article.image || 'https://raihanraaz.me/og-image.png',
    author: {
      '@type': 'Person',
      name: article.author,
      url: 'https://raihanraaz.me/about',
    },
    publisher: {
      '@type': 'Person',
      name: 'Raihan Raaz',
      logo: {
        '@type': 'ImageObject',
        url: 'https://raihanraaz.me/favicon.svg',
      },
    },
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': article.url,
    },
  };
};

export const generateCourseSchema = (course: {
  title: string;
  description: string;
  image?: string;
  price: number;
  instructor: string;
  url: string;
}) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.description,
    image: course.image || 'https://raihanraaz.me/og-image.png',
    provider: {
      '@type': 'Person',
      name: course.instructor,
      sameAs: 'https://raihanraaz.me/about',
    },
    offers: {
      '@type': 'Offer',
      price: course.price,
      priceCurrency: 'BDT',
      availability: 'https://schema.org/InStock',
    },
    url: course.url,
  };
};

export const generateProductSchema = (product: {
  title: string;
  description: string;
  image?: string;
  price: number;
  url: string;
  sku?: string;
}) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    image: product.image || 'https://raihanraaz.me/og-image.png',
    brand: {
      '@type': 'Brand',
      name: 'Raihan Raaz',
    },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'BDT',
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Person',
        name: 'Raihan Raaz',
      },
    },
    sku: product.sku,
    url: product.url,
  };
};

export const generatePublicationSchema = (publication: {
  title: string;
  abstract?: string;
  authors: string[];
  publishedYear: number;
  journal?: string;
  conference?: string;
  doi?: string;
  url: string;
}) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    headline: publication.title,
    abstract: publication.abstract,
    author: publication.authors.map(name => ({
      '@type': 'Person',
      name,
    })),
    datePublished: `${publication.publishedYear}`,
    publisher: publication.journal || publication.conference,
    identifier: publication.doi ? {
      '@type': 'PropertyValue',
      propertyID: 'DOI',
      value: publication.doi,
    } : undefined,
    url: publication.url,
  };
};

export const generateBreadcrumbSchema = (items: { name: string; url: string }[]) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
};