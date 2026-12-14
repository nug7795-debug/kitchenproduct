import Home from '../../../page';

export function generateStaticParams() {
  return [
    { campaign: 'kitchen-offers', offer: 'a1kitchenv2' },
    { campaign: 'vjsc53f', offer: 'a1kitchenv2' },
  ];
}

export default function OfferHomePage() {
  return <Home />;
}
