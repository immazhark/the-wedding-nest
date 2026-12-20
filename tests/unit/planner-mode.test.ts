import { describe, expect, it } from "vitest";
import { plannerMode } from "../../src/lib/site/release";
import { STAGES, emptyEnquiry, type EnquiryState } from "../../src/lib/enquiry/schema";
import {
  firstIncompleteStage,
  nextStage,
  plannerStages,
  previousStage,
} from "../../src/lib/enquiry/flow";

const DUMMY = "1x00000000000000000000AA";
const REAL = "0x4AAAAAAAexample";

describe("planner mode for each release configuration", () => {
  it("design preview: not released, intake off", () => {
    expect(plannerMode({})).toBe("preview");
  });

  it("isolated staging: intake on with a dummy key stays a fictional-data submit build", () => {
    expect(plannerMode({ enquiriesEnabled: "true", turnstileSiteKey: DUMMY })).toBe("submit");
    // A release flag never turns a dummy-key test build into a public experience.
    expect(
      plannerMode({ publicRelease: "true", enquiriesEnabled: "true", turnstileSiteKey: DUMMY }),
    ).toBe("submit");
  });

  it("released website with live intake off is contact-only", () => {
    expect(plannerMode({ publicRelease: "true" })).toBe("contact-only");
    expect(plannerMode({ publicRelease: "true", enquiriesEnabled: "false" })).toBe("contact-only");
  });

  it("future released website with live intake on keeps the five-step submit flow", () => {
    expect(
      plannerMode({ publicRelease: "true", enquiriesEnabled: "true", turnstileSiteKey: REAL }),
    ).toBe("submit");
  });

  it.each(["TRUE", "1", "", undefined])("does not treat release=%s as approval", (flag) => {
    expect(plannerMode({ publicRelease: flag })).toBe("preview");
  });
});

describe("contact-only stage order", () => {
  const order = plannerStages("contact-only");
  const complete: EnquiryState = {
    ...emptyEnquiry(),
    occasions: ["engagement"],
    scope: "full-planning",
  };

  it("has exactly Occasion, Scope, Style, Details", () => {
    expect(order.map((s) => s.title)).toEqual(["Occasion", "Scope", "Style", "Details"]);
  });

  it("keeps all five stages for submit and preview builds", () => {
    expect(plannerStages("submit")).toEqual(STAGES);
    expect(plannerStages("preview")).toEqual(STAGES);
  });

  it("goes from Details straight to review, and never back into contact", () => {
    expect(nextStage("logistics", order)).toBeNull();
    expect(previousStage("occasion", order)).toBeNull();
    expect(previousStage("logistics", order)).toBe("style");
  });

  it("does not demand contact details when every planning step is complete", () => {
    expect(firstIncompleteStage(complete, order)).toBeNull();
    // The five-step flow still requires contact details.
    expect(firstIncompleteStage(complete)).toBe("contact");
  });
});
