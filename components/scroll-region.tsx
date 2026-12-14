import type { ComponentProps } from 'react';
import { cn } from 'cn';

/**
 * Focus ring of a scrolling box, for keyboard focus only: a click into the box focuses it without a ring.
 * Shared by every box that scrolls on its own, so they all look the same when tabbed to.
 */
export const scrollRegionFocus =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/**
 * A box that scrolls on its own (a wide table, a long code block), reachable with Tab so it can be scrolled with
 * the arrow keys, and named for screen readers by `label`.
 */
export function ScrollRegion({ label, className, ...props }: ComponentProps<'div'> & { label: string }) {
  return <div role="region" aria-label={label} tabIndex={0} className={cn(scrollRegionFocus, className)} {...props} />;
}
