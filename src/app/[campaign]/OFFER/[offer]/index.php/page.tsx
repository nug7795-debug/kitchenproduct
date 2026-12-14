import Home from '../../../../page';

export function generateStaticParams() {
  return [{ campaign: 'vjsc53f', offer: 'a1kitchenv2' }];
}

export default function OfferIndexPhpHomePage() {
  return <Home />;
}
