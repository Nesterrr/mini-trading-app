import { createLink } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';

type RowAnchorProps = ComponentPropsWithRef<'a'> & { selected: boolean };

/**
 * The router marks an active link `aria-current="page"`, and nothing can turn that off. A row
 * picks a stock in a list rather than a page, so it says `"true"` for the selected stock,
 * whether or not the URL names it.
 */
function RowAnchor({ selected, ...anchorProps }: RowAnchorProps) {
  return <a {...anchorProps} aria-current={selected ? 'true' : undefined} />;
}

/** A row's link to its stock, as a router link. */
export const RowLink = createLink(RowAnchor);
