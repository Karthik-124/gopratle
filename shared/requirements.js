// Shared field definitions keep the form and server validation in agreement.
export const EVENT_TYPES = [
  "Wedding",
  "Corporate event",
  "Concert",
  "Festival",
  "Private celebration",
  "Other",
];

export const CATEGORIES = {
  planner: {
    label: "Event Planner",
    shortLabel: "Planner",
    description: "The big picture, down to the last detail.",
    step2: [
      {
        name: "services",
        label: "What do you need help with?",
        type: "multiselect",
        options: [
          "Full event planning",
          "Venue sourcing",
          "Decor & styling",
          "Vendor management",
          "On-day coordination",
        ],
      },
      {
        name: "guestCount",
        label: "Expected guests",
        type: "number",
        min: 1,
        max: 100000,
        placeholder: "e.g. 250",
      },
      {
        name: "planningStage",
        label: "Where are you in the process?",
        type: "select",
        options: [
          "Starting from scratch",
          "Some things are booked",
          "Need help with the final details",
        ],
      },
    ],
    step3: [
      {
        name: "support",
        label: "How would you like to work together?",
        type: "select",
        options: [
          "End-to-end planning & execution",
          "Planning & advice only",
          "On-site coordination only",
        ],
      },
    ],
  },
  performer: {
    label: "Performer",
    shortLabel: "Performer",
    description: "The people who make the room come alive.",
    step2: [
      {
        name: "actType",
        label: "What kind of act?",
        type: "select",
        options: [
          "Live band",
          "Solo musician",
          "DJ",
          "Dancer / dance group",
          "Emcee / host",
          "Comedian",
          "Other",
        ],
      },
      {
        name: "style",
        label: "Style, genre or language",
        type: "text",
        maxLength: 120,
        placeholder: "e.g. Acoustic Bollywood, Hindi & English",
      },
      {
        name: "performerCount",
        label: "Number of performers",
        type: "number",
        min: 1,
        max: 500,
        placeholder: "e.g. 4",
      },
    ],
    step3: [
      {
        name: "duration",
        label: "Performance length (minutes)",
        type: "number",
        min: 5,
        max: 1440,
        placeholder: "e.g. 90",
      },
      {
        name: "equipment",
        label: "Sound & equipment",
        type: "select",
        options: [
          "Provided at the venue",
          "Performer should bring it",
          "To be discussed",
        ],
      },
    ],
  },
  crew: {
    label: "Crew",
    shortLabel: "Crew",
    description: "The hands that keep everything running.",
    step2: [
      {
        name: "roles",
        label: "Which roles do you need?",
        type: "multiselect",
        options: [
          "Event coordination",
          "Stage & production",
          "Sound & lighting",
          "Hospitality & registration",
          "Setup & logistics",
        ],
      },
      {
        name: "headcount",
        label: "Crew members needed",
        type: "number",
        min: 1,
        max: 1000,
        placeholder: "e.g. 8",
      },
      {
        name: "experience",
        label: "Experience level",
        type: "select",
        options: [
          "Entry level welcome",
          "Some event experience",
          "Experienced professionals",
        ],
      },
    ],
    step3: [
      {
        name: "shiftHours",
        label: "Shift length (hours per day)",
        type: "number",
        min: 1,
        max: 24,
        placeholder: "e.g. 8",
      },
      { name: "callTime", label: "Daily call time", type: "time" },
      {
        name: "meals",
        label: "Meals for the crew",
        type: "select",
        options: ["Provided", "Not provided", "To be discussed"],
      },
    ],
  },
};

export function today() {
  // Use the visitor's local date; ISO timestamps can shift the calendar day.
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function emptyRequirement() {
  return {
    eventName: "",
    eventType: "",
    startDate: "",
    endDate: "",
    location: "",
    venue: "",
    category: "",
    details: {},
    budget: "",
    contactName: "",
    email: "",
    notes: "",
  };
}

function validDate(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

function text(value, max, min = 1) {
  return (
    typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max
  );
}

export function validateRequirement(data, step, currentDate = today()) {
  const errors = {};
  const check = (number) => !step || step === number;
  const category = typeof data.category === "string" ? data.category : "";
  if (check(1)) {
    if (!text(data.eventName, 120, 3))
      errors.eventName = "Enter an event name between 3 and 120 characters.";
    if (!EVENT_TYPES.includes(data.eventType))
      errors.eventType = "Choose an event type.";
    if (!validDate(data.startDate))
      errors.startDate = "Choose a valid start date.";
    else if (data.startDate < currentDate)
      errors.startDate = "Choose today or a future date.";
    if (
      data.endDate &&
      (!validDate(data.endDate) ||
        (validDate(data.startDate) && data.endDate < data.startDate))
    )
      errors.endDate = "End date must be on or after the start date.";
    if (!text(data.location, 120, 2))
      errors.location = "Enter a city or location (2–120 characters).";
    if (data.venue && !text(data.venue, 160))
      errors.venue = "Keep the venue under 160 characters.";
    if (!Object.hasOwn(CATEGORIES, category))
      errors.category = "Choose who you are looking for.";
  }
  const config = Object.hasOwn(CATEGORIES, category)
    ? CATEGORIES[category]
    : null;
  for (const number of [2, 3]) {
    if (!check(number) || !config) continue;
    for (const field of config[`step${number}`]) {
      const value = data.details?.[field.name];
      let valid;
      if (field.type === "number")
        valid =
          value !== "" &&
          value != null &&
          ["number", "string"].includes(typeof value) &&
          Number.isInteger(Number(value)) &&
          Number(value) >= field.min &&
          Number(value) <= field.max;
      else if (field.type === "select") valid = field.options.includes(value);
      else if (field.type === "multiselect")
        valid =
          Array.isArray(value) &&
          value.length > 0 &&
          value.length <= field.options.length &&
          new Set(value).size === value.length &&
          value.every((item) => field.options.includes(item));
      else if (field.type === "time")
        valid =
          typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
      else valid = text(value, field.maxLength || 120);
      if (!valid)
        errors[`details.${field.name}`] =
          field.type === "number"
            ? `Enter a whole number from ${field.min} to ${field.max}.`
            : `Please complete “${field.label}”.`;
    }
  }
  if (check(3)) {
    if (
      !["number", "string"].includes(typeof data.budget) ||
      !/^\d+$/.test(String(data.budget)) ||
      Number(data.budget) < 1 ||
      Number(data.budget) > 100000000
    )
      errors.budget = "Enter a total budget from ₹1 to ₹10,00,00,000.";
    if (!text(data.contactName, 100, 2))
      errors.contactName = "Enter your name (2–100 characters).";
    if (
      !text(data.email, 254) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
    )
      errors.email = "Enter a valid email address.";
    if (data.notes && !text(data.notes, 2000))
      errors.notes = "Keep additional notes under 2,000 characters.";
  }
  return errors;
}

export function normalizeRequirement(data) {
  // Whitelist fields so category changes and unknown request keys never leak into MongoDB.
  const config = CATEGORIES[data.category];
  const details = {};
  for (const field of [...config.step2, ...config.step3]) {
    const value = data.details[field.name];
    details[field.name] =
      field.type === "number"
        ? Number(value)
        : typeof value === "string"
          ? value.trim()
          : value;
  }
  return {
    eventName: data.eventName.trim(),
    eventType: data.eventType,
    startDate: data.startDate,
    endDate: data.endDate || data.startDate,
    location: data.location.trim(),
    venue: (data.venue || "").trim(),
    category: data.category,
    details,
    budget: Number(data.budget),
    contactName: data.contactName.trim(),
    email: data.email.trim().toLowerCase(),
    notes: (data.notes || "").trim(),
  };
}
