import PaymentClient from './PaymentClient';

export function generateStaticParams() {
  return [{ id: '_' }];
}

export default function PaymentPage() {
  return <PaymentClient />;
}
