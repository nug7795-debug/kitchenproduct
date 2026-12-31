import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { resolveOfferCategory } from '../../../../lib/storefront-server';

export const dynamic = 'force-dynamic';

interface OfferPageProps {
  params: Promise<{ campaign: string; offer: string }>;
}

export async function generateMetadata({ params }: OfferPageProps): Promise<Metadata> {
  const { campaign, offer } = await params;
  const category = await resolveOfferCategory(offer, campaign).catch(() => null);
  const canonicalPath = `/${encodeURIComponent(campaign)}/OFFER/${encodeURIComponent(offer)}`;
  const categoryName = category?.name || 'Special';
  const title = `${categoryName} Deals — Flipkart - Sale is Now Live`;
  const description = `Shop ${categoryName} deals. Big Discounts & Fast Delivery across India.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      type: 'website',
    },
  };
}

export default async function OfferHomePage() {
  redirect('/');
}
