import EditProductClient from './EditProductClient';

export function generateStaticParams() {
  return [{ id: '_' }];
}

export default function EditProductPage() {
  return <EditProductClient />;
}
