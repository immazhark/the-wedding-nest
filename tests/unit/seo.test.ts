import { describe, expect, it } from "vitest";
import {
  SITE,
  canonicalUrl,
  pageTitle,
  robotsContent,
  organizationJsonLd,
  serviceJsonLd,
  sitePageJsonLd,
} from "../../src/lib/site/config";

describe("site metadata", () => {
  it("uses the registered production domain", () => {
    expect(SITE.url).toBe("https://theweddingnest.in");
  });

  it("builds page titles with the brand name once", () => {
    expect(pageTitle()).toBe("The Wedding Nest — Weddings & celebrations in Hyderabad");
    expect(pageTitle("Plan your event")).toBe("Plan your event · The Wedding Nest");
  });

  it("builds absolute canonical URLs with a trailing slash and no query", () => {
    expect(canonicalUrl("/")).toBe("https://theweddingnest.in/");
    expect(canonicalUrl("/plan-your-event")).toBe("https://theweddingnest.in/plan-your-event/");
    expect(canonicalUrl("/plan-your-event/?utm=x")).toBe(
      "https://theweddingnest.in/plan-your-event/",
    );
  });

  it("is not indexable unless explicitly enabled for an approved production launch", () => {
    expect(robotsContent(false)).toBe("noindex, nofollow");
    expect(robotsContent(true)).toBe("index, follow");
  });

  it("provides only verified facts in Organization structured data", () => {
    const raw = organizationJsonLd();
    const json = JSON.parse(raw);
    expect(json).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://theweddingnest.in/#organization",
      name: "The Wedding Nest",
      url: "https://theweddingnest.in",
      telephone: "+919966973113",
      email: "theweddingnest.events@gmail.com",
      founder: { "@type": "Person", name: "Mohammed Ather Khan", telephone: "+918686773095" },
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "09:00",
        closes: "00:00",
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "12-2-1/D/68, Zeba Bagh, Asif Nagar",
        addressLocality: "Hyderabad",
        addressRegion: "Telangana",
        postalCode: "500028",
        addressCountry: "IN",
      },
      sameAs: ["https://www.instagram.com/twn.events/", "https://www.facebook.com/twn.events"],
    });
    for (const unapproved of ["aggregateRating", "review", "priceRange", "openingHours"]) {
      expect(json).not.toHaveProperty(unapproved);
    }
  });

  it("only lists owner-supplied public contact details", () => {
    expect(SITE.instagram).toBe("https://www.instagram.com/twn.events/");
    expect(SITE.facebook).toBe("https://www.facebook.com/twn.events");
    expect(SITE.phone).toBe("+919966973113");
    expect(SITE.email).toBe("theweddingnest.events@gmail.com");
    // WhatsApp uses the same number as the phone.
    expect(SITE.whatsapp).toBe("https://wa.me/919966973113");
    expect(SITE.address.postalCode).toBe("500028");
    expect(SITE.hours).toBe("every day, 9:00 am to 12:00 midnight");
    expect(SITE.founder.name).toBe("Mohammed Ather Khan");
    expect(SITE.founder.phone).toBe("+918686773095");
    // twn.events was an earlier domain the business no longer uses or owns.
    expect(JSON.stringify(SITE)).not.toMatch(/https?:\/\/(www\.)?twn\.events/);
  });
});

describe("service structured data", () => {
  const doc = JSON.parse(
    serviceJsonLd(
      { title: "Hyderabadi wedding catering", description: "Four menus <b>shaped</b> around you." },
      "/services/hyderabadi-wedding-catering/",
    ),
  );
  it("describes the approved page and links to the organization", () => {
    expect(doc["@type"]).toBe("Service");
    expect(doc.url).toMatch(/\/services\/hyderabadi-wedding-catering\/$/);
    expect(doc.provider["@id"]).toMatch(/#organization$/);
    expect(doc.areaServed.name).toContain("Hyderabad");
  });
  it("never invents prices, ratings, reviews or offers", () => {
    for (const key of ["offers", "aggregateRating", "review", "priceRange", "price"]) {
      expect(doc).not.toHaveProperty(key);
    }
  });
  it("is safe to embed in an inline script", () => {
    expect(serviceJsonLd({ title: "x </script>", description: "y" }, "/s/")).not.toContain("<");
  });
});

describe("website and page structured data", () => {
  it("links canonical page and website identities to the verified publisher", () => {
    const doc = JSON.parse(
      sitePageJsonLd({
        title: "Plan your event",
        description: "Plan",
        path: "/plan-your-event?x=1#form",
      }),
    );
    const [website, page] = doc["@graph"];
    expect(website).toEqual({
      "@type": "WebSite",
      "@id": "https://theweddingnest.in/#website",
      url: "https://theweddingnest.in/",
      name: SITE.name,
      inLanguage: "en-IN",
      publisher: { "@id": "https://theweddingnest.in/#organization" },
    });
    expect(page).toEqual({
      "@type": "WebPage",
      "@id": "https://theweddingnest.in/plan-your-event/#webpage",
      url: "https://theweddingnest.in/plan-your-event/",
      name: "Plan your event",
      description: "Plan",
      inLanguage: "en-IN",
      isPartOf: { "@id": website["@id"] },
      publisher: website.publisher,
    });
  });

  it("links a service to the page describing it and escapes inline text", () => {
    const path = "/services/hyderabadi-wedding-catering/";
    const content = { title: "Catering </script>", description: "Approved menus" };
    const raw = sitePageJsonLd({ ...content, path });
    expect(raw).not.toContain("<");
    const [, page] = JSON.parse(raw)["@graph"];
    expect(JSON.parse(serviceJsonLd(content, path)).mainEntityOfPage).toEqual({
      "@id": page["@id"],
    });
  });
});
