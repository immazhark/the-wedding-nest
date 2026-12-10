/**
 * Editorial case-study CTA only transfers a known occasion into the planner.
 * No client details, URLs, notes, budget or names are copied from a story.
 */
import { OCCASIONS, isOneOf } from "../enquiry/schema";
import type { MediaEntry } from "../media/schema";

/** Non-event image categories must not be guessed into an occasion. */
export function storyPlannerHref(category: MediaEntry["category"]): string {
  // Mehendi is classified under Pre-Wedding (owner decision, 8 Dec 2026).
  const occasion = category === "mehndi" ? "pre-wedding" : category;
  return isOneOf(OCCASIONS, occasion)
    ? `/plan-your-event/?occasion=${occasion}`
    : "/plan-your-event/";
}
