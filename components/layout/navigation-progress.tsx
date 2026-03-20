"use client";

import NextTopLoader from "nextjs-toploader";

/**
 * Thin top bar + subtle crawl while App Router navigates between pages.
 */
export function NavigationProgress() {
  return (
    <NextTopLoader
      color="var(--primary)"
      height={3}
      showSpinner={false}
      crawlSpeed={200}
      speed={200}
      shadow={false}
      zIndex={99999}
    />
  );
}
