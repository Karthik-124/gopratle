import { CATEGORIES } from "@gopratle/shared";

export function formatDate(value) {
  if (!value) return "Date to be decided";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function money(value) {
  return value
    ? `₹${Number(value).toLocaleString("en-IN")}`
    : "Budget to be added";
}

function Row({ label, children }) {
  return (
    <div className="review-row">
      <dt>{label}</dt>
      <dd>{children || "—"}</dd>
    </div>
  );
}

export default function Review({ data, onEdit }) {
  const config = CATEGORIES[data.category];
  return (
    <div className="review">
      <section>
        <div className="review-heading">
          <h3>Event basics</h3>
          <button
            type="button"
            className="text-button"
            onClick={() => onEdit(1)}
          >
            Edit basics
          </button>
        </div>
        <dl>
          <Row label="Event">{data.eventName}</Row>
          <Row label="Type">{data.eventType}</Row>
          <Row label="Dates">
            {formatDate(data.startDate)}
            {data.endDate && data.endDate !== data.startDate
              ? ` – ${formatDate(data.endDate)}`
              : ""}
          </Row>
          <Row label="Location">{data.location}</Row>
          {data.venue && <Row label="Venue">{data.venue}</Row>}
          <Row label="Looking for">{config.label}</Row>
        </dl>
      </section>
      <section>
        <div className="review-heading">
          <h3>{config.label} brief</h3>
          <button
            type="button"
            className="text-button"
            onClick={() => onEdit(2)}
          >
            Edit details
          </button>
        </div>
        <dl>
          {config.step2.map((field) => (
            <Row key={field.name} label={field.label}>
              {Array.isArray(data.details[field.name])
                ? data.details[field.name].join(", ")
                : data.details[field.name]}
            </Row>
          ))}
        </dl>
      </section>
      <section>
        <div className="review-heading">
          <h3>Logistics & contact</h3>
          <button
            type="button"
            className="text-button"
            onClick={() => onEdit(3)}
          >
            Edit logistics
          </button>
        </div>
        <dl>
          {config.step3.map((field) => (
            <Row key={field.name} label={field.label}>
              {data.details[field.name]}
            </Row>
          ))}
          <Row label="Total budget">{money(data.budget)}</Row>
          <Row label="Contact">{data.contactName}</Row>
          <Row label="Email">{data.email}</Row>
          {data.notes && <Row label="Additional notes">{data.notes}</Row>}
        </dl>
      </section>
    </div>
  );
}
