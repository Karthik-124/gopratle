export default function Field({
  name,
  label,
  error,
  optional = false,
  children,
}) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {label} {optional && <span className="optional">(optional)</span>}
      </label>
      {children}
      {error && (
        <p className="field-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
