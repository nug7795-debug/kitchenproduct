import Link from 'next/link';
import type { ComponentProps } from 'react';

export type NoPrefetchLinkProps = ComponentProps<typeof Link>;

export default function NoPrefetchLink(props: NoPrefetchLinkProps) {
  return <Link prefetch={false} {...props} />;
}
