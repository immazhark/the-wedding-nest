/**
 * Plan Your Event — client controller. All rules live in src/lib/enquiry (unit tested);
 * this file only maps the form to EnquiryState, steps between panels and stores a
 * non-sensitive draft. Submission is enabled only by the explicit build-time gate.
 */
import {
  emptyEnquiry,
  serviceOptionsFor,
  type EnquiryState,
  type ServiceId,
  type StageId,
} from "../lib/enquiry/schema";
import {
  fieldError,
  firstIncompleteStage,
  nextStage,
  plannerStages,
  previousStage,
  stageError,
  type PlannerField,
} from "../lib/enquiry/flow";
import { DRAFT_STORAGE_KEY, restoreDraft, toDraft } from "../lib/enquiry/draft";
import { applyPlannerIntent, readPlannerIntent } from "../lib/enquiry/intent";
import { summarise } from "../lib/enquiry/summary";
import { previewPlanLinks, previewPlanText } from "../lib/enquiry/share";
import { FIELD_STAGE, fieldMessage, submitEnquiry, type SubmitResult } from "../lib/enquiry/submit";
import { ENQUIRY_TURNSTILE_ACTION } from "../lib/enquiry/turnstile-contract";
import { createTurnstileLoader } from "../lib/enquiry/turnstile";
import { validateEnquiry } from "../lib/enquiry/validate";

// Loaded only when a visitor reaches review with sending on.
const loadTurnstile = createTurnstileLoader();

type Panel = StageId | "review" | "sent";

const values = (fd: FormData, name: string) => fd.getAll(name).map(String);

export function readState(form: HTMLFormElement): EnquiryState {
  const fd = new FormData(form);
  const base = emptyEnquiry();
  const dateValue = String(fd.get("date") ?? "");
  return {
    ...base,
    occasions: values(fd, "occasions") as EnquiryState["occasions"],
    scope: (fd.get("scope") as EnquiryState["scope"]) ?? null,
    services: values(fd, "services") as EnquiryState["services"],
    styles: values(fd, "styles") as EnquiryState["styles"],
    date:
      fd.get("dateKind") === "date" ? { kind: "date", value: dateValue } : { kind: "undecided" },
    guestCount: String(fd.get("guestCount") ?? ""),
    location: String(fd.get("location") ?? ""),
    budget: (fd.get("budget") || null) as EnquiryState["budget"],
    notes: String(fd.get("notes") ?? ""),
    name: String(fd.get("name") ?? ""),
    phone: String(fd.get("phone") ?? ""),
    contactChannel: (fd.get("contactChannel") ?? "whatsapp") as EnquiryState["contactChannel"],
    consent: fd.get("consent") === "yes",
    marketingConsent: fd.get("marketingConsent") === "yes",
  };
}

function check(form: HTMLFormElement, name: string, wanted: readonly string[]) {
  form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((input) => {
    input.checked = wanted.includes(input.value);
  });
}

function applyState(form: HTMLFormElement, s: EnquiryState) {
  check(form, "occasions", s.occasions);
  check(form, "scope", s.scope ? [s.scope] : []);
  check(form, "services", s.services);
  check(form, "styles", s.styles);
  check(form, "dateKind", [s.date.kind]);
  check(form, "budget", s.budget ? [s.budget] : []);
  check(form, "contactChannel", [s.contactChannel]);
  const set = (name: string, v: string) => {
    const el = form.elements.namedItem(name);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.value = v;
  };
  set("date", s.date.kind === "date" ? s.date.value : "");
  set("guestCount", s.guestCount);
  set("location", s.location);
}

const storage = {
  load(): unknown {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw === null) return null;
      const parsed: unknown = JSON.parse(raw);
      if (parsed === null) this.clear();
      return parsed;
    } catch {
      // A corrupt legacy value must not persist indefinitely in browser storage.
      this.clear();
      return null;
    }
  },
  save(s: EnquiryState, now = Date.now()) {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(toDraft(s, now)));
    } catch {
      /* storage unavailable: the planner still works without a draft */
    }
  },
  clear() {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  },
};

export function initPlanner(form: HTMLFormElement) {
  const root = form.closest<HTMLElement>("[data-planner]") ?? document.body;
  const panels = [...form.querySelectorAll<HTMLElement>("[data-stage]")];
  const errorEl = form.querySelector<HTMLElement>("[data-error]")!;
  const errorHome = errorEl.parentElement!;
  const errorAnchor = errorEl.nextSibling;
  const feedbackFields = new Set<string>(["date", "guestCount", "name", "phone", "consent"]);
  let invalidField: string | null = null;
  let focusingValidation = false;
  let pointerActive = false;
  let pendingBlur: HTMLInputElement | null = null;
  const backBtn = form.querySelector<HTMLButtonElement>("[data-back]")!;
  const nextBtn = form.querySelector<HTMLButtonElement>("[data-next]")!;
  const nextLabel = form.querySelector<HTMLElement>("[data-next-label]")!;
  const servicesBox = form.querySelector<HTMLElement>("[data-services]")!;
  const dateField = form.querySelector<HTMLElement>("[data-date-field]")!;
  const summaryEl = form.querySelector<HTMLElement>("[data-summary]")!;
  const stepCount = root.querySelector<HTMLElement>("[data-step-count]");
  const progressBar = root.querySelector<HTMLElement>("[data-progress-bar]");
  const progressTrack = root.querySelector<HTMLElement>("[data-progress-track]");
  const resetBtn = form.querySelector<HTMLButtonElement>("[data-reset]")!;
  const reviewReturnBtn = form.querySelector<HTMLButtonElement>("[data-review-return]")!;
  let current: Panel = "occasion";
  let editingReview = false;
  let pendingService: ServiceId | undefined;
  let copyAttempt = 0;
  let serverError: { field: keyof EnquiryState; value: string } | null = null;
  const sending = form.dataset["submit"] === "on" ? initSending() : null;
  // Released website with intake off renders no contact stage at all.
  const stages = plannerStages(
    sending ? "submit" : "contactOnly" in form.dataset ? "contact-only" : "preview",
  );
  const lastStage = stages[stages.length - 1]!.id;

  /** Live submission (only when the build enables it). */
  function initSending() {
    const sendBtn = form.querySelector<HTMLButtonElement>("[data-send]")!;
    const sendLabel = form.querySelector<HTMLElement>("[data-send-label]")!;
    const status = form.querySelector<HTMLElement>("[data-send-status]")!;
    const widgetEl = form.querySelector<HTMLElement>("[data-turnstile]")!;
    const reference = form.querySelector<HTMLElement>("[data-reference]")!;
    const sitekey = form.dataset["sitekey"] ?? "";
    let key: string | null = null; // one key per reviewed payload: retries reuse it
    let token = "";
    let widgetId: string | undefined;
    let busy = false;
    let reviewing = false;
    let reviewAttempt = 0;
    const waitForCheck = "Please wait for the quick check above to finish, then send.";
    const checkUnavailable = "The quick check couldn’t load. Please refresh the page.";

    const resetCheck = () => {
      token = "";
      if (widgetId !== undefined) window.turnstile?.reset(widgetId);
    };

    sendBtn.addEventListener("click", async () => {
      if (busy) return;
      if (!token) {
        status.textContent = waitForCheck;
        return;
      }
      busy = true;
      sendBtn.disabled = true;
      backBtn.disabled = true;
      resetBtn.disabled = true;
      summaryEl.querySelectorAll<HTMLButtonElement>("[data-edit-stage]").forEach((button) => {
        button.disabled = true;
      });
      form.setAttribute("aria-busy", "true");
      sendLabel.textContent = "Sending…";
      status.textContent = "";
      let result: SubmitResult;
      try {
        key ??= crypto.randomUUID();
        result = await submitEnquiry(readState(form), token, key);
      } catch {
        result = { kind: "retryable" };
      } finally {
        busy = false;
        sendBtn.disabled = false;
        backBtn.disabled = false;
        resetBtn.disabled = false;
        summaryEl.querySelectorAll<HTMLButtonElement>("[data-edit-stage]").forEach((button) => {
          button.disabled = false;
        });
        form.removeAttribute("aria-busy");
        sendLabel.textContent = "Send enquiry";
      }
      switch (result.kind) {
        case "accepted":
          storage.clear();
          reference.textContent = result.id.slice(0, 8).toUpperCase();
          show("sent");
          return;
        case "invalid": {
          const [field, code] = Object.entries(result.errors)[0] as [
            keyof EnquiryState,
            NonNullable<(typeof result.errors)[keyof EnquiryState]>,
          ];
          key = null; // the payload will change
          show(FIELD_STAGE[field]);
          errorEl.textContent = fieldMessage(field, code);
          serverError = { field, value: JSON.stringify(readState(form)[field]) };
          const input = [...form.querySelectorAll<HTMLElement>(`[name="${field}"]`)].find(
            (el) => !el.closest("[hidden]"),
          );
          focusInvalid(input);
          return;
        }
        case "conflict":
          // The previous key refers to another stored payload. Never claim
          // changes were saved, and never auto-send a second enquiry.
          key = null;
          resetCheck();
          status.textContent =
            "An earlier enquiry may already be saved under this reference, but these answers differ. Please review your details and send again to create a separate enquiry.";
          return;
        case "verification":
          resetCheck();
          status.textContent = "The quick check expired. Please let it finish again, then send.";
          return;
        case "retryable":
          resetCheck();
          status.textContent =
            "We couldn’t send your enquiry just now. Your answers are still here — please try again in a moment.";
          return;
        case "rejected":
          status.textContent =
            "Something went wrong with this enquiry. Please call +91 99669 73113 or message us on Instagram @twn.events instead.";
          return;
      }
    });

    return {
      isBusy: () => busy,
      async enterReview() {
        reviewing = true;
        const attempt = ++reviewAttempt;
        token = "";
        status.textContent = "";
        try {
          const ts = await loadTurnstile();
          // A visitor may have gone back (and returned) while the external script loaded.
          if (!reviewing || attempt !== reviewAttempt) return;
          if (widgetId === undefined) {
            widgetId = ts.render(widgetEl, {
              sitekey,
              action: ENQUIRY_TURNSTILE_ACTION,
              theme: "light",
              callback: (t: string) => {
                if (!reviewing) return;
                token = t;
                // A fresh token resolves verification feedback, not a failed send.
                // Keep transaction outcomes visible until an explicit retry or navigation.
                if (status.textContent === waitForCheck || status.textContent === checkUnavailable)
                  status.textContent = "";
              },
              "expired-callback": () => (token = ""),
              "error-callback": () => {
                if (!reviewing) return;
                token = "";
                status.textContent = checkUnavailable;
              },
            });
          } else resetCheck();
        } catch {
          if (!reviewing || attempt !== reviewAttempt) return;
          status.textContent =
            "The quick check couldn’t load. Go back and return to review to try again, or call +91 99669 73113 or message us on Instagram @twn.events.";
        }
      },
      leaveReview() {
        reviewing = false;
        reviewAttempt++;
        token = "";
        key = null;
      },
    };
  }

  function syncConditional() {
    const s = readState(form);
    servicesBox.hidden = s.scope !== "specific-services";
    const allowed = new Set<string>(serviceOptionsFor(s.occasions).map((o) => o.id));
    servicesBox.querySelectorAll<HTMLElement>(".choice").forEach((label) => {
      const input = label.querySelector<HTMLInputElement>("input")!;
      const show = s.scope === "specific-services" && allowed.has(input.value);
      label.hidden = !allowed.has(input.value);
      if (!show) input.checked = false;
    });
    dateField.hidden = s.date.kind !== "date";
    showServicePreview();
  }

  // Overview of the most recently chosen service, shown in place so no navigation is needed.
  let lastPicked = "";
  function showServicePreview() {
    const picked = [
      ...servicesBox.querySelectorAll<HTMLInputElement>('input[name="services"]:checked'),
    ].map((i) => i.value);
    if (!picked.includes(lastPicked)) lastPicked = picked[picked.length - 1] ?? "";
    servicesBox.querySelectorAll<HTMLElement>("[data-service-preview]").forEach((el) => {
      el.hidden = el.dataset.servicePreview !== lastPicked;
    });
  }
  servicesBox.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === "services" && t.checked) lastPicked = t.value;
    showServicePreview();
  });

  function renderSummary() {
    const state = readState(form);
    if (!sending) {
      const links = previewPlanLinks(state);
      const whatsapp = form.querySelector<HTMLAnchorElement>("[data-share-whatsapp]");
      const email = form.querySelector<HTMLAnchorElement>("[data-share-email]");
      if (whatsapp) whatsapp.href = links.whatsapp;
      if (email) email.href = links.email;
    }
    const rows = summarise(state).filter(
      (row) =>
        sending ||
        row.stage !== "contact" ||
        (row.label === "Name" ? state.name.trim().length > 0 : state.phone.trim().length > 0),
    );
    summaryEl.replaceChildren(
      ...rows.flatMap((row) => {
        const dt = document.createElement("dt");
        dt.textContent = row.label;
        const dd = document.createElement("dd");
        const value = document.createElement("span");
        value.className = "summary-value";
        value.textContent = row.value; // Never interpret user-supplied answers as HTML.
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "summary-edit link-underline";
        edit.dataset["editStage"] = row.stage;
        edit.setAttribute("aria-label", `Edit ${row.label.toLowerCase()}`);
        edit.textContent = "Edit";
        dd.append(value, edit);
        return [dt, dd];
      }),
    );
  }

  const order: Panel[] = [...stages.map((s) => s.id), "review"];

  function show(panel: Panel, focus = true) {
    pendingBlur = null;
    // A previous copy acknowledgement must not describe an edited plan.
    if (panel !== current) {
      copyAttempt++; // Invalidate pending clipboard results after navigation.
      const status = form.querySelector<HTMLElement>("[data-copy-status]");
      if (status) status.textContent = "";
      const fallback = form.querySelector<HTMLElement>("[data-copy-fallback]");
      if (fallback) fallback.hidden = true;
      const field = form.querySelector<HTMLTextAreaElement>("[data-copy-fallback-text]");
      if (field) field.value = "";
    }
    if (panel === "review" || panel === "sent") editingReview = false;
    // Only real navigation animates; the initial render stays still.
    if (focus)
      form.dataset["direction"] =
        order.indexOf(panel) < order.indexOf(current) ? "back" : "forward";
    current = panel;
    panels.forEach((p) => (p.hidden = p.dataset["stage"] !== panel));
    const index =
      panel === "review" || panel === "sent"
        ? stages.length
        : stages.findIndex((s) => s.id === panel);
    if (stepCount)
      stepCount.textContent =
        panel === "sent"
          ? "Sent"
          : panel === "review"
            ? "Review"
            : `Step ${index + 1} of ${stages.length}`;
    progressTrack?.setAttribute("aria-valuenow", String(Math.min(index + 1, stages.length)));
    progressTrack?.setAttribute("aria-valuetext", stepCount?.textContent ?? "");
    // CSSOM writes are allowed by the CSP (inline style attributes in markup are not).
    progressBar?.style.setProperty(
      "transform",
      `scaleX(${Math.min(index + 1, stages.length) / stages.length})`,
    );
    root.querySelectorAll<HTMLElement>("[data-progress-item]").forEach((item, i) => {
      item.toggleAttribute("data-done", i < index);
      if (i === index) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    backBtn.hidden = panel === "occasion" || panel === "sent";
    reviewReturnBtn.hidden = !editingReview || panel === "review" || panel === "sent";
    nextBtn.hidden = panel === "review" || panel === "sent";
    resetBtn.hidden = panel === "sent";
    resetBtn.closest<HTMLElement>(".planner-nav")!.hidden = panel === "sent";
    nextLabel.textContent = panel === lastStage ? "Review" : "Continue";
    errorEl.textContent = "";
    errorHome.insertBefore(errorEl, errorAnchor);
    serverError = null;
    clearInvalidFields();
    if (panel === "review") {
      renderSummary();
      sending?.enterReview();
    } else sending?.leaveReview();
    if (focus) {
      const heading = panels
        .find((p) => p.dataset["stage"] === panel)
        ?.querySelector<HTMLElement>(".stage-title");
      heading?.focus({ preventScroll: true });
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  function clearInvalidFields() {
    invalidField = null;
    form.querySelectorAll<HTMLElement>("[aria-invalid]").forEach((input) => {
      input.removeAttribute("aria-invalid");
      const descriptions = (input.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter((id) => id && id !== "planner-error-msg");
      if (descriptions.length) input.setAttribute("aria-describedby", descriptions.join(" "));
      else input.removeAttribute("aria-describedby");
    });
  }

  function focusInvalid(el: HTMLElement | undefined | null, focus = true) {
    if (!el) return;
    clearInvalidFields();
    invalidField = el.getAttribute("name");
    el.setAttribute("aria-invalid", "true");
    const descriptions = el.getAttribute("aria-describedby");
    el.setAttribute(
      "aria-describedby",
      [descriptions, "planner-error-msg"].filter(Boolean).join(" "),
    );
    // Keep corrections with text inputs rather than below the entire stage.
    // Group/consent feedback stays outside the input's label and its hit area.
    const field = el.closest<HTMLElement>(".field");
    const container = field ?? el.closest<HTMLElement>(".consent");
    if (container) container.append(errorEl);
    else errorHome.insertBefore(errorEl, errorAnchor);
    if (focus) {
      // Focusing the first error can synchronously blur a different invalid input.
      // That blur must not replace the message/association we are focusing here.
      focusingValidation = true;
      try {
        el.focus();
      } finally {
        focusingValidation = false;
      }
      // A phone keyboard or short viewport must not hide the correction below focus.
      field?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }

  function markInvalid(stage: StageId, s: EnquiryState) {
    const field =
      stage === "contact"
        ? !s.name.trim()
          ? "name"
          : stageError("contact", { ...s, consent: true })
            ? "phone"
            : s.consent
              ? null
              : "consent"
        : stage === "logistics"
          ? s.date.kind === "date" && stageError("logistics", { ...s, guestCount: "" })
            ? "date"
            : "guestCount"
          : null;

    // Grouped checkboxes/radios return a RadioNodeList from form.elements,
    // so find a real input to focus when a selection stage is incomplete.
    const choice =
      stage === "occasion"
        ? form.querySelector<HTMLInputElement>('input[name="occasions"]')
        : stage === "scope"
          ? s.scope === "specific-services"
            ? [...form.querySelectorAll<HTMLInputElement>('input[name="services"]')].find(
                (input) => !input.closest<HTMLElement>(".choice")?.hidden,
              )
            : form.querySelector<HTMLInputElement>('input[name="scope"]')
          : null;
    const el = choice ?? (field ? form.elements.namedItem(field) : null);
    if (el instanceof HTMLElement) focusInvalid(el);
  }

  errorEl.id = "planner-error-msg";

  // The virtual keyboard's Next action and plain Enter should move within the
  // current stage, not bypass a following optional or required text field.
  form.addEventListener("keydown", (event) => {
    if (
      event.key !== "Enter" ||
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229 ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.enterKeyHint !== "next") return;
    const stage = input.closest<HTMLElement>("[data-stage]");
    if (!stage || stage.hidden || stage.dataset["stage"] !== current) return;
    const nextName =
      input.name === "guestCount" ? "location" : input.name === "name" ? "phone" : null;
    const nextInput = nextName ? form.elements.namedItem(nextName) : null;
    if (
      !(nextInput instanceof HTMLInputElement) ||
      nextInput.disabled ||
      nextInput.closest("[data-stage]") !== stage
    )
      return;
    event.preventDefault();
    nextInput.focus();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault(); // stages advance in place; sending (if enabled) has its own button
    pendingBlur = null;
    if (current === "review" || current === "sent") return;
    const s = readState(form);
    const error = stageError(current, s);
    if (error) {
      errorEl.textContent = error;
      markInvalid(current, s);
      return;
    }
    show(nextStage(current, stages) ?? "review");
  });

  // The non-sending design preview can be explored without entering fictional or
  // real contact details. This control does not exist in submission-enabled builds.
  const previewSkip = form.querySelector<HTMLButtonElement>("[data-preview-skip-contact]");
  previewSkip?.addEventListener("click", () => {
    if (sending || current !== "contact") return;
    for (const name of ["name", "phone"]) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement) field.value = "";
    }
    for (const name of ["consent", "marketingConsent"]) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement) field.checked = false;
    }
    show("review");
  });

  // Copying is an explicit user action. No network call or contact data is involved.
  const copyChoices = form.querySelector<HTMLButtonElement>("[data-copy-choices]");
  copyChoices?.addEventListener("click", async () => {
    const status = form.querySelector<HTMLElement>("[data-copy-status]");
    const fallback = form.querySelector<HTMLElement>("[data-copy-fallback]");
    const field = form.querySelector<HTMLTextAreaElement>("[data-copy-fallback-text]");
    if (!status || sending || current !== "review") return;
    const text = previewPlanText(readState(form));
    const attempt = ++copyAttempt;
    try {
      await navigator.clipboard.writeText(text);
      if (attempt !== copyAttempt || current !== "review") return;
      if (fallback) fallback.hidden = true;
      if (field) field.value = "";
      status.textContent = "Planning choices copied. You can paste them into a message.";
    } catch {
      if (attempt !== copyAttempt || current !== "review") return;
      status.textContent = "Select and copy the planning choices below. No details were sent.";
      if (fallback && field) {
        field.value = text;
        fallback.hidden = false;
        field.focus();
        field.select();
      }
    }
  });

  backBtn.addEventListener("click", () => {
    if (current === "sent") return;
    if (current === "review") return show(lastStage);
    const prev = previousStage(current, stages);
    if (prev) show(prev);
  });

  // localStorage is synchronous. Only persistent planning choices should trigger
  // writes; typing a name, phone, venue or notes never touches browser storage.
  const draftFields = new Set([
    "occasions",
    "scope",
    "services",
    "styles",
    "dateKind",
    "date",
    "guestCount",
    "budget",
  ]);
  // Clear resolved validation feedback as soon as typed answers become valid,
  // without waiting for blur/change on mobile keyboards.
  function clearResolvedError() {
    if (current === "review" || current === "sent" || !errorEl.textContent) return;
    const state = readState(form);
    if (serverError) {
      // A lightweight stage check cannot overrule a server rejection. Keep its
      // feedback until the rejected answer changes and passes shared validation.
      if (JSON.stringify(state[serverError.field]) === serverError.value) return;
      const validation = validateEnquiry(state);
      if (!validation.ok && validation.errors[serverError.field]) return;
    }
    const error =
      invalidField && feedbackFields.has(invalidField)
        ? fieldError(invalidField as PlannerField, state)
        : stageError(current, state);
    if (!error) {
      errorEl.textContent = "";
      serverError = null;
      clearInvalidFields();
    }
  }

  function validateBlur(input: HTMLInputElement) {
    if (
      focusingValidation ||
      !feedbackFields.has(input.name) ||
      input.closest<HTMLElement>("[data-stage]")?.dataset["stage"] !== current ||
      serverError
    )
      return;
    const error = fieldError(input.name as PlannerField, readState(form));
    if (!error) return;
    errorEl.textContent = error;
    // Blur validation must never pull focus back from the visitor's next control.
    focusInvalid(input, false);
  }

  // A correction can increase a field's height. Never move a clicked control
  // between pointerdown and pointerup, or its click/checkbox activation can be lost.
  form.addEventListener("pointerdown", () => {
    pointerActive = true;
    pendingBlur = null;
  });
  document.addEventListener("pointerup", () => (pointerActive = false));
  document.addEventListener("pointercancel", () => {
    pointerActive = false;
    pendingBlur = null;
  });
  document.addEventListener("click", () => {
    if (!pendingBlur) return;
    setTimeout(() => {
      if (pointerActive) return;
      const input = pendingBlur;
      pendingBlur = null;
      if (input) validateBlur(input);
    }, 0);
  });
  form.addEventListener("focusout", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || focusingValidation) return;
    // These actions validate, navigate or reset themselves. Their result takes
    // precedence over feedback for the field being left.
    if (event.relatedTarget instanceof HTMLElement && event.relatedTarget.closest("button")) return;
    if (pointerActive) pendingBlur = input;
    else validateBlur(input);
  });

  form.addEventListener("change", (event) => {
    const target = event.target;
    // A specific-service link may arrive before any occasion is chosen.
    // Honour it only after an eligible occasion is selected; never guess one.
    if (target instanceof HTMLInputElement && target.name === "scope") {
      pendingService = undefined; // The visitor's explicit scope choice takes precedence.
    }
    if (target instanceof HTMLInputElement && target.name === "occasions" && pendingService) {
      const state = readState(form);
      if (serviceOptionsFor(state.occasions).some((option) => option.id === pendingService)) {
        check(form, "scope", ["specific-services"]);
        check(form, "services", [...state.services, pendingService]);
        pendingService = undefined;
      }
    }
    syncConditional();
    if (target instanceof HTMLInputElement && draftFields.has(target.name))
      storage.save(readState(form));
    clearResolvedError();
  });
  form.addEventListener("input", (event) => {
    const target = event.target;
    // Keep free-form count/date edits resumable before they lose focus.
    if (target instanceof HTMLInputElement && ["guestCount", "date"].includes(target.name))
      storage.save(readState(form));
    clearResolvedError();
  });

  summaryEl.addEventListener("click", (event) => {
    if (current !== "review" || sending?.isBusy()) return;
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-edit-stage]");
    const target = button?.dataset["editStage"];
    if (!stages.some((stage) => stage.id === target)) return;
    editingReview = true;
    show(target as StageId);
  });

  reviewReturnBtn.addEventListener("click", () => {
    if (!editingReview || current === "review" || current === "sent") return;
    const state = readState(form);
    const incomplete = firstIncompleteStage(state, stages);
    if (incomplete && (sending || incomplete !== "contact")) {
      show(incomplete);
      errorEl.textContent = stageError(incomplete, state) ?? "Please review this step.";
      markInvalid(incomplete, state);
      return;
    }
    show("review");
  });

  resetBtn.addEventListener("click", () => {
    editingReview = false;
    pendingService = undefined;
    storage.clear();
    form.reset();
    applyState(form, emptyEnquiry());
    syncConditional();
    // A reset must remain a reset after reload, even if the visitor arrived
    // through a preselected occasion/service link. Keep unrelated URL context.
    const url = new URL(window.location.href);
    if (url.searchParams.has("occasion") || url.searchParams.has("service")) {
      url.searchParams.delete("occasion");
      url.searchParams.delete("service");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    show("occasion");
  });

  // Restore only valid selections. Purge stale/corrupt drafts, and rewrite any
  // valid legacy draft through the allow-listed serializer so stray personal
  // fields cannot remain in localStorage. Preserve the original expiry time.
  const rawDraft = storage.load();
  const restored = restoreDraft(rawDraft, Date.now());
  if (rawDraft !== null) {
    storage.clear();
    if (restored) storage.save(restored, (rawDraft as { savedAt: number }).savedAt);
  }
  const restoredState = restored ?? emptyEnquiry();
  const intent = readPlannerIntent(window.location.search);
  const initialState = applyPlannerIntent(restoredState, intent);
  pendingService =
    intent.service && !initialState.services.includes(intent.service) ? intent.service : undefined;
  applyState(form, initialState);
  syncConditional();
  if (initialState !== restoredState) storage.save(readState(form));
  show("occasion", false);
}
