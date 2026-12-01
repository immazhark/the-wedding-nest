import { describe, expect, it } from "vitest";
import { editorialBreadcrumbs } from "../../src/lib/site/breadcrumbs";

describe("editorial breadcrumbs", () => {
  it.each(["services/hyderabadi-wedding-catering", "stories/reviewed-walima"])(
    "matches visible navigation to canonical structured data for %s",
    (route) => {
      const { items, jsonLd } = editorialBreadcrumbs({ title: "Reviewed page", path: `/${route}` });
      expect(items).toEqual([
        { name: "Home", href: "/" },
        { name: "Reviewed page", href: `/${route}/` },
      ]);
      const doc = JSON.parse(jsonLd);
      expect(doc["@type"]).toBe("BreadcrumbList");
      expect(doc["@id"]).toBe(`https://theweddingnest.in/${route}/#breadcrumb`);
      expect(doc.itemListElement).toEqual(
        items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: `https://theweddingnest.in${item.href}`,
        })),
      );
    },
  );

  it("escapes inline JSON-LD without changing the page label", () => {
    const title = "Reviewed </script><script>alert(1)</script>";
    const { items, jsonLd } = editorialBreadcrumbs({ title, path: "/stories/reviewed-event/" });
    expect(jsonLd).not.toContain("<");
    expect(items[1]?.name).toBe(title);
    expect(JSON.parse(jsonLd).itemListElement[1].name).toBe(title);
  });

  it.each(["/operator/", "/api/enquiry", "/services/", "https://example.com/stories/event/"])(
    "rejects a non-editorial document path: %s",
    (path) => {
      expect(() => editorialBreadcrumbs({ title: "Page", path })).toThrow();
    },
  );
});
