export function getBaseProductOrderCount(productId: string | number): number {
  const idStr = String(productId || 'product');
  let hash = 0;
  for (let i = 0; i < idStr.length; i++) {
    hash = idStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return 1500 + (Math.abs(hash) % 3000);
}
