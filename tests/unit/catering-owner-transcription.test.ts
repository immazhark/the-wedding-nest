import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseMenuBody } from "../../src/lib/services/menu";

const page = JSON.parse(
  readFileSync("src/content/services/hyderabadi-wedding-catering.json", "utf8"),
) as { sections: { title: string; body: string }[] };

// Independent expected content: the owner's four brochures as transcribed in the 10 Dec 2026 directive.
// Never derive these values from the implementation.
const EXPECTED: Record<string, { tagline: string; courses: Record<string, string[]> }> = {
  "Deccani Delight": {
    tagline: "Simple flavors, true Hyderabadi soul.",
    courses: {
      Platter: ["Veg Rolls", "Stick Chicken", "Chicken Pakoda", "Chicken Strips"],
      "Main Course": [
        "Chicken Harees",
        "Tandoori Chicken",
        "Dum Ka Chicken",
        "Kashmiri Pulao",
        "Mirchi Ka Salan",
        "Dahi Ki Chatni",
      ],
      Salads: ["Green Salad"],
      Breads: ["Rumali Roti"],
      Desserts: ["5 Star Qubani", "Kashmiri Rabdi"],
      "Main Table": ["Chicken Leg Roast", "Kaddu Ka Meetha"],
      Beverages: ["Water Bottles"],
    },
  },
  "Nawabi Zaiqa": {
    tagline: "A Royal touch in every bite.",
    courses: {
      Platter: ["Veg Rolls", "Crispy Fish", "Pancko Chicken", "Tandoori Chicken"],
      "Main Course": [
        "Mutton Harees/Mutton Marag",
        "Achari Chicken",
        "Pepper Chicken",
        "Zaffrani Mutton Biryani",
        "Mirchi Ka Salan",
        "Dahi Ki Chatni",
      ],
      Salads: ["Green Salad", "Russian Salad"],
      Breads: ["Mulayam Naan", "Laccha Paratha"],
      Desserts: ["Cream Fruit Salad", "Litchi Rabdi"],
      "Main Table": ["Chicken Leg Roast", "Mutton Mandi", "Joyzi Halwa"],
      Beverages: ["Water Bottles"],
    },
  },
  "Daawat-E-Khaas": {
    tagline: "For those who savor the special.",
    courses: {
      "Sea Food Platter": ["Golden Fried Prawns", "Crispy Fish"],
      "Mix Platter": ["Veg Rolls", "Malai Cheese Roll", "Chicken Tikka Kebab"],
      "Main Course": [
        "Mutton Marag",
        "Achari Chicken",
        "Pepper Chicken",
        "Zaffrani Mutton Biryani",
        "Mirchi Ka Salan",
        "Dahi Ki Chatni",
      ],
      Salads: ["Green Salad", "Russian Salad"],
      Breads: ["Afghani Naan", "Laccha Paratha"],
      Desserts: ["Fruit Punch", "Malayi Rabdi"],
      "Main Table": ["Chicken Leg Roast", "Mutton Mandi", "Mutton Kareli", "Joyzi Halwa"],
      Beverages: ["Water Bottles", "Arabian Champagne"],
    },
  },
  "Shahi Dastarkhwaan": {
    tagline: "The grandeur of Hyderabad on your table.",
    courses: {
      "Shahi Platter": ["Adana Kebab", "Mulayam Luqmi"],
      "Sea Food Platter": ["Golden Fried Prawns", "Crispy Fish"],
      "Mix Platter": ["Veg Rolls", "Zafraani Cheese Roll", "Malayi Kebab"],
      "Main Course": [
        "Mutton Marag",
        "Achari Chicken",
        "Pepper Chicken",
        "Kadayi Mutton",
        "Zaffrani Mutton Biryani",
        "Mirchi Ka Salan",
        "Dahi Ki Chatni",
      ],
      Salads: ["Green Salad", "Russian Salad"],
      Breads: ["Afghani Naan", "Laccha Paratha"],
      Desserts: ["Fruit Punch", "Kaddu Ka Meetha", "Kashmiri Rabdi"],
      "Main Table": [
        "Chicken Leg Roast",
        "Mutton Mandi",
        "Mutton Kareli",
        "Mutton Chops",
        "Joyzi Halwa",
      ],
      Beverages: ["Water Bottles", "Arabian Champagne"],
      Counters: ["Tea", "Paan"],
    },
  },
};

describe("catering menus match the owner transcription exactly", () => {
  it("has the four menus in order", () => {
    expect(page.sections.slice(0, 4).map((s) => s.title)).toEqual(Object.keys(EXPECTED));
  });
  for (const [name, want] of Object.entries(EXPECTED)) {
    it(`${name}: tagline, categories, entries and order`, () => {
      const section = page.sections.find((s) => s.title === name)!;
      const menu = parseMenuBody(section.body)!;
      expect(menu.tagline).toBe(want.tagline);
      expect(menu.courses.map((c) => c.label)).toEqual(Object.keys(want.courses));
      for (const c of menu.courses)
        expect(c.items, `${name} / ${c.label}`).toEqual(want.courses[c.label]);
    });
  }
  it("totals 32 categories and 90 entries", () => {
    const all = Object.values(EXPECTED).flatMap((m) => Object.values(m.courses));
    expect([all.length, all.flat().length]).toEqual([32, 90]);
  });
});
