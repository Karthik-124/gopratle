"use client";

import { useEffect, useRef, useState } from "react";
import {
  CATEGORIES,
  EVENT_TYPES,
  emptyRequirement,
  today,
  validateRequirement,
} from "@gopratle/shared";
import Field from "../components/Field";
import Icon from "../components/Icon";
import CategoryFields from "../components/CategoryFields";
import Review, { formatDate, money } from "../components/Review";

const DRAFT_KEY = "gopratle-requirement-v1";
const STEPS = [
  "Event basics",
  "Your requirements",
  "Logistics & budget",
  "Review & post",
];
const TITLES = [
  "First, set the scene.",
  "Find the right people.",
  "Let’s talk details.",
  "One last look.",
];
const DESCRIPTIONS = [
  "A few details about your event. We’ll take it from there.",
  "Tell us what you have in mind. A clear brief makes all the difference.",
  "The practical things that help everyone plan ahead.",
  "Check your brief, then send it our way.",
];

export default function Home() {
  const [data, setData] = useState(emptyRequirement);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const submissionId = useRef(null);
  const heading = useRef(null);
  const errorSummary = useRef(null);
  const busy = useRef(false);
  const config = CATEGORIES[data.category];

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (saved?.data && typeof saved.data === "object") {
        const restored = emptyRequirement();
        for (const key of Object.keys(restored))
          if (key !== "details" && typeof saved.data[key] === "string")
            restored[key] = saved.data[key];
        if (!Object.hasOwn(CATEGORIES, restored.category))
          restored.category = "";
        // Restore only known fields with the value type expected by each control.
        if (restored.category)
          for (const field of [
            ...CATEGORIES[restored.category].step2,
            ...CATEGORIES[restored.category].step3,
          ]) {
            const value = saved.data.details?.[field.name];
            const validType =
              field.type === "multiselect"
                ? Array.isArray(value) &&
                  value.every((item) => typeof item === "string")
                : ["string", "number"].includes(typeof value);
            if (validType) restored.details[field.name] = value;
          }
        setData(restored);
        submissionId.current =
          typeof saved.submissionId === "string" ? saved.submissionId : null;
        setNotice("Your saved draft is back. Pick up where you left off.");
      }
    } catch {
      /* A blocked or outdated draft should not block the form. */
    }
    setHydrated(true);
  }, []);

  function update(name, value) {
    setData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "category" && previous.category !== value
        ? { details: {} }
        : {}),
    }));
    submissionId.current = null;
    setErrors({});
    setNotice("");
    setSubmitError("");
  }

  function updateDetails(name, value) {
    setData((previous) => ({
      ...previous,
      details: { ...previous.details, [name]: value },
    }));
    submissionId.current = null;
    setErrors({});
    setNotice("");
    setSubmitError("");
  }

  function goTo(number) {
    setStep(number);
    setErrors({});
    setSubmitError("");
    requestAnimationFrame(() => heading.current?.focus());
  }

  function saveDraft() {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ data, submissionId: submissionId.current }),
      );
      setNotice(
        "Draft saved on this browser. You can come back to it anytime.",
      );
    } catch {
      setNotice(
        "This browser could not save your draft. Keep this tab open to continue.",
      );
    }
  }

  function showErrors(nextErrors) {
    setErrors(nextErrors);
    requestAnimationFrame(() => errorSummary.current?.focus());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy.current) return;
    const nextErrors = validateRequirement(data, step < 4 ? step : undefined);
    if (Object.keys(nextErrors).length) {
      if (step === 4)
        setStep(
          [1, 2, 3].find(
            (number) => Object.keys(validateRequirement(data, number)).length,
          ) || 1,
        );
      showErrors(nextErrors);
      return;
    }
    if (step < 4) {
      goTo(step + 1);
      return;
    }
    busy.current = true;
    setSending(true);
    setSubmitError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      submissionId.current ||= crypto.randomUUID();
      // Keep the ID across retries, including a refresh after a lost response.
      try {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ data, submissionId: submissionId.current }),
        );
      } catch {
        /* Storage is optional. */
      }
      const api = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
      ).replace(/\/$/, "");
      const response = await fetch(`${api}/api/requirements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, submissionId: submissionId.current }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.errors) {
          const invalidStep = [1, 2, 3].find(
            (number) => Object.keys(validateRequirement(data, number)).length,
          );
          if (invalidStep) setStep(invalidStep);
          showErrors(result.errors);
        }
        throw new Error(
          result.message || "We couldn’t save your brief. Please try again.",
        );
      }
      if (!result.requirement?.id)
        throw new Error("We didn’t receive a receipt. Please try again.");
      setReceipt(result.requirement);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* Successful submission does not depend on storage. */
      }
      requestAnimationFrame(() => heading.current?.focus());
    } catch (error) {
      setSubmitError(
        error.name === "AbortError"
          ? "The request took too long. Your brief is still here. Try again; the same brief won’t be posted twice."
          : error instanceof TypeError
            ? "We couldn’t reach the server. Check your connection and try again. Your brief is still here."
            : error.message,
      );
    } finally {
      clearTimeout(timeout);
      busy.current = false;
      setSending(false);
    }
  }

  function inputProps(name) {
    return {
      id: name,
      name,
      value: data[name],
      required: !["venue", "endDate", "notes"].includes(name),
      disabled: sending || !hydrated,
      onChange: (event) => update(name, event.target.value),
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="/" aria-label="GoPratle home">
            <span className="brand-mark" aria-hidden="true">
              g<span>p</span>
              <i />
            </span>
            <span>
              go<span className="brand-light">pratle</span>
              <span className="brand-period">.</span>
            </span>
          </a>
          <span className="workspace-label">EVENT WORKSPACE</span>
          {!receipt && (
            <button
              className="save-button"
              type="button"
              onClick={saveDraft}
              disabled={sending || !hydrated}
            >
              <Icon name="save" size={17} />
              <span>Save draft</span>
            </button>
          )}
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar" aria-label="Your progress">
          <div className="sidebar-intro">
            <span className="eyebrow">LET’S MAKE IT HAPPEN</span>
            <h2>
              Good events.
              <br />
              Great people.
            </h2>
            <p>
              Bring them together with
              <br /> a little help from us.
            </p>
          </div>
          <nav aria-label="Requirement steps">
            <ol className="steps">
              {STEPS.map((label, index) => (
                <li
                  key={label}
                  className={`${step === index + 1 && !receipt ? "active" : ""} ${step > index + 1 || receipt ? "complete" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => goTo(index + 1)}
                    disabled={sending || Boolean(receipt) || index + 1 > step}
                    aria-current={
                      step === index + 1 && !receipt ? "step" : undefined
                    }
                  >
                    <span className="step-number">
                      {step > index + 1 || receipt ? (
                        <Icon name="check" size={15} />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span>{label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div className="sidebar-note">
            <span className="little-flower" aria-hidden="true">
              ✳
            </span>
            <p>
              A good brief is the start
              <br />
              of something memorable.
            </p>
          </div>
        </aside>
        <main id="main-content" className="main-content">
          {receipt ? (
            <div className="success-panel">
              <div className="success-icon">
                <Icon name="check" size={30} />
              </div>
              <span className="eyebrow">BRIEF RECEIVED</span>
              <h1 ref={heading} tabIndex={-1}>
                You’re one step closer.
              </h1>
              <p>
                Your requirement for <strong>{receipt.eventName}</strong> is
                saved under{" "}
                <strong>{CATEGORIES[receipt.category]?.label}</strong>.
              </p>
              <div className="receipt">
                <span>Requirement reference</span>
                <code>{receipt.id}</code>
                <span>
                  Saved {new Date(receipt.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
              <p className="success-note">
                Keep your reference handy. You can use it to identify this brief
                later.
              </p>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setData(emptyRequirement());
                  submissionId.current = null;
                  setNotice("");
                  goTo(1);
                }}
              >
                Post another requirement
              </button>
            </div>
          ) : (
            <>
              <div className="page-heading">
                <span className="eyebrow">
                  POST A REQUIREMENT <span className="heading-divider">/</span>{" "}
                  STEP {step} OF 4
                </span>
                <h1 ref={heading} tabIndex={-1}>
                  {TITLES[step - 1]}
                </h1>
                <p>{DESCRIPTIONS[step - 1]}</p>
              </div>
              {notice && (
                <p className="notice" role="status">
                  {notice}
                </p>
              )}
              <form
                noValidate
                onSubmit={handleSubmit}
                className="form-card"
                aria-busy={sending}
              >
                <div className="card-heading">
                  <span className="section-icon">
                    <Icon
                      name={
                        step === 1 ? "calendar" : data.category || "planner"
                      }
                    />
                  </span>
                  <div>
                    <h2>
                      {step === 1
                        ? "The essentials"
                        : step === 2
                          ? `${config?.label} requirements`
                          : step === 3
                            ? "Make the details count"
                            : "Your event brief"}
                    </h2>
                    <p>
                      {step === 1
                        ? "Start with the what, when and where."
                        : step === 2
                          ? "A little direction goes a long way."
                          : step === 3
                            ? "Your budget is for the whole requirement, in INR."
                            : "Everything in one place, ready to go."}
                    </p>
                  </div>
                  <span className="card-step">0{step}</span>
                </div>
                {Object.keys(errors).length > 0 && (
                  <div
                    className="error-summary"
                    ref={errorSummary}
                    tabIndex={-1}
                    role="alert"
                  >
                    <strong>A few things need your attention.</strong>
                    <ul>
                      {Object.entries(errors).map(([key, message]) => (
                        <li key={key}>{message}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="form-body">
                  {step === 1 && (
                    <>
                      <Field
                        name="eventName"
                        label="What’s your event called?"
                        error={errors.eventName}
                      >
                        <input
                          {...inputProps("eventName")}
                          maxLength={120}
                          placeholder="e.g. The December Social"
                          autoComplete="off"
                        />
                      </Field>
                      <Field
                        name="eventType"
                        label="Type of event"
                        error={errors.eventType}
                      >
                        <select {...inputProps("eventType")}>
                          <option value="">Select your event type</option>
                          {EVENT_TYPES.map((type) => (
                            <option key={type}>{type}</option>
                          ))}
                        </select>
                      </Field>
                      <div className="field-row">
                        <Field
                          name="startDate"
                          label="Start date"
                          error={errors.startDate}
                        >
                          <input
                            {...inputProps("startDate")}
                            type="date"
                            min={today()}
                          />
                        </Field>
                        <Field
                          name="endDate"
                          label="End date"
                          optional
                          error={errors.endDate}
                        >
                          <input
                            {...inputProps("endDate")}
                            type="date"
                            min={data.startDate || today()}
                          />
                        </Field>
                      </div>
                      <div className="field-row">
                        <Field
                          name="location"
                          label="City / location"
                          error={errors.location}
                        >
                          <input
                            {...inputProps("location")}
                            maxLength={120}
                            placeholder="e.g. Hyderabad"
                            autoComplete="address-level2"
                          />
                        </Field>
                        <Field
                          name="venue"
                          label="Venue"
                          optional
                          error={errors.venue}
                        >
                          <input
                            {...inputProps("venue")}
                            maxLength={160}
                            placeholder="Have a place in mind?"
                          />
                        </Field>
                      </div>
                      <fieldset
                        className="category-field"
                        aria-describedby={
                          errors.category ? "category-error" : "category-hint"
                        }
                      >
                        <legend>Who are you looking for?</legend>
                        <p className="field-hint" id="category-hint">
                          Choose one category for this requirement.
                        </p>
                        <div className="category-grid">
                          {Object.entries(CATEGORIES).map(([key, category]) => (
                            <label
                              key={key}
                              className={`category-option ${data.category === key ? "selected" : ""}`}
                            >
                              <input
                                type="radio"
                                name="category"
                                value={key}
                                checked={data.category === key}
                                disabled={!hydrated}
                                onChange={() => update("category", key)}
                              />
                              <span className="radio-dot" />
                              <Icon name={key} size={27} />
                              <strong>{category.label}</strong>
                              <span className="category-description">
                                {category.description}
                              </span>
                            </label>
                          ))}
                        </div>
                        {errors.category && (
                          <p className="field-error" id="category-error">
                            {errors.category}
                          </p>
                        )}
                      </fieldset>
                    </>
                  )}
                  {step === 2 && config && (
                    <CategoryFields
                      fields={config.step2}
                      values={data.details}
                      errors={errors}
                      onChange={updateDetails}
                      disabled={sending}
                    />
                  )}
                  {step === 3 && config && (
                    <>
                      <CategoryFields
                        fields={config.step3}
                        values={data.details}
                        errors={errors}
                        onChange={updateDetails}
                        disabled={sending}
                      />
                      <Field
                        name="budget"
                        label="Total budget (INR)"
                        error={errors.budget}
                      >
                        <div className="input-prefix">
                          <span aria-hidden="true">₹</span>
                          <input
                            {...inputProps("budget")}
                            type="number"
                            min="1"
                            max="100000000"
                            step="1"
                            placeholder="e.g. 50000"
                          />
                        </div>
                      </Field>
                      <div className="contact-heading">
                        <h3>A point of contact</h3>
                        <p>These details stay with your brief.</p>
                      </div>
                      <div className="field-row">
                        <Field
                          name="contactName"
                          label="Your name"
                          error={errors.contactName}
                        >
                          <input
                            {...inputProps("contactName")}
                            autoComplete="name"
                            maxLength={100}
                            placeholder="Full name"
                          />
                        </Field>
                        <Field
                          name="email"
                          label="Email address"
                          error={errors.email}
                        >
                          <input
                            {...inputProps("email")}
                            autoComplete="email"
                            type="email"
                            maxLength={254}
                            placeholder="you@example.com"
                          />
                        </Field>
                      </div>
                      <Field
                        name="notes"
                        label="Anything else we should know?"
                        optional
                        error={errors.notes}
                      >
                        <textarea
                          {...inputProps("notes")}
                          maxLength={2000}
                          rows={4}
                          placeholder="Special requests, inspiration, access details…"
                        />
                        <span className="character-count">
                          {data.notes.length}/2000
                        </span>
                      </Field>
                    </>
                  )}
                  {step === 4 && <Review data={data} onEdit={goTo} />}
                </div>
                {submitError && (
                  <p className="submit-error" role="alert">
                    {submitError}
                  </p>
                )}
                <div className="form-footer">
                  <div>
                    {step > 1 ? (
                      <button
                        type="button"
                        className="back-button"
                        disabled={sending}
                        onClick={() => goTo(step - 1)}
                      >
                        Back
                      </button>
                    ) : (
                      <span className="required-note">
                        All fields required unless marked optional.
                      </span>
                    )}
                  </div>
                  <button
                    className="primary-button"
                    type="submit"
                    disabled={sending || !hydrated}
                  >
                    {sending
                      ? "Posting your brief…"
                      : step === 4
                        ? "Post requirement"
                        : "Continue"}
                  </button>
                </div>
              </form>
              <p className="privacy-note">
                <Icon name="lock" size={14} />
                {step === 4
                  ? "Posting saves your brief. It does not make a booking or payment."
                  : "Your plans are in good hands. Nothing is posted until you review."}
              </p>
            </>
          )}
        </main>
        {!receipt && (
          <aside className="brief-sidebar" aria-label="Live brief summary">
            <div className="brief-card">
              <div className="brief-top">
                <span className="eyebrow">YOUR EVENT, AT A GLANCE</span>
                <span className="brief-tag">THE BRIEF</span>
              </div>
              <div className="ticket-art" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <i>
                  make it
                  <br />
                  <em>memorable.</em>
                </i>
              </div>
              <h2>{data.eventName || "Something good is coming."}</h2>
              <p className="brief-type">
                {data.eventType || "Let’s put your plans on paper."}
              </p>
              <div className="brief-rule" />
              <dl className="brief-details">
                <div>
                  <dt>
                    <Icon name="calendar" size={17} />
                    When
                  </dt>
                  <dd>
                    {formatDate(data.startDate)}
                    {data.endDate && data.endDate !== data.startDate && (
                      <>
                        <br />
                        to {formatDate(data.endDate)}
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>
                    <Icon name="pin" size={17} />
                    Where
                  </dt>
                  <dd>
                    {data.location || "Location to be added"}
                    {data.venue && <small>{data.venue}</small>}
                  </dd>
                </div>
                <div>
                  <dt>
                    <Icon name={data.category || "crew"} size={17} />
                    Who
                  </dt>
                  <dd>{config?.label || "Your people, to be picked"}</dd>
                </div>
              </dl>
              <div className="brief-budget">
                <span>ESTIMATED BUDGET</span>
                <strong>{money(data.budget)}</strong>
              </div>
            </div>
            <div className="help-note">
              <strong>Not sure about every detail?</strong>
              <p>
                Start with what you know. You can go back and edit before
                posting.
              </p>
            </div>
          </aside>
        )}
      </div>
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} GoPratle</span>
        <span>Made for moments that matter.</span>
      </footer>
    </>
  );
}
