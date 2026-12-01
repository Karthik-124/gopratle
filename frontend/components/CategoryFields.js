import Field from "./Field";

export default function CategoryFields({
  fields,
  values,
  errors,
  onChange,
  disabled,
}) {
  return fields.map((field) => {
    const name = `details.${field.name}`;
    const error = errors[name];
    if (field.type === "multiselect")
      return (
        <fieldset
          key={name}
          className="choice-field"
          aria-describedby={error ? `${name}-error` : undefined}
        >
          <legend>{field.label}</legend>
          <p className="field-hint">Select all that apply.</p>
          <div className="checkbox-grid">
            {field.options.map((option) => (
              <label key={option} className="checkbox-option">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={(values[field.name] || []).includes(option)}
                  onChange={(event) => {
                    const selected = values[field.name] || [];
                    onChange(
                      field.name,
                      event.target.checked
                        ? [...selected, option]
                        : selected.filter((value) => value !== option),
                    );
                  }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
          {error && (
            <p className="field-error" id={`${name}-error`}>
              {error}
            </p>
          )}
        </fieldset>
      );
    const props = {
      required: true,
      id: name,
      name,
      disabled,
      value: values[field.name] ?? "",
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `${name}-error` : undefined,
      onChange: (event) => onChange(field.name, event.target.value),
    };
    return (
      <Field key={name} name={name} label={field.label} error={error}>
        {field.type === "select" ? (
          <select {...props}>
            <option value="">Select an option</option>
            {field.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ) : (
          <input
            {...props}
            type={field.type}
            min={field.min}
            max={field.max}
            step={field.type === "number" ? 1 : undefined}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
          />
        )}
      </Field>
    );
  });
}
