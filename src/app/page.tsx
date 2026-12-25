import type { Metadata } from 'next';
import { StorefrontView } from '../components/home/StorefrontView';
import { getStorefrontCatalogFromD1 } from '../lib/storefront-server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Flipkart - Sale is Now Live',
  description:
    'Shop deals across Travel & Luggage, Home, Electronics, Kitchen & Lifestyle with fast delivery across India.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Flipkart - Sale is Now Live',
    description:
      'Shop deals across Travel & Luggage, Home, Electronics, Kitchen & Lifestyle with fast delivery across India.',
    url: '/',
    type: 'website',
  },
};

export default async function Home() {
  const { products, categories } = await getStorefrontCatalogFromD1().catch(() => ({
    products: [],
    categories: [],
    badgesConfig: null,
  }));

  return <StorefrontView initialProducts={products} categories={categories} />;
}
