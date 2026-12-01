import { canonicalUrl } from "./config";

export interface BreadcrumbItem {
  name: string;
  href: string;
}

/** Only real editorial documents: never invent a services/stories index route. */
export function editorialBreadcrumbs(page: { title: string; path: string }): {
  items: readonly BreadcrumbItem[];
  jsonLd: string;
} {
  if (!/^\/(?:services|stories)\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(page.path)) {
    throw new Error("Breadcrumbs require an editorial document path");
  }
  const current = canonicalUrl(page.path);
  const items = [
    { name: "Home", href: "/" },
    { name: page.title, href: new URL(current).pathname },
  ];
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${current}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.href),
    })),
  }).replace(/</g, "\\u003c");
  return { items, jsonLd };
}
