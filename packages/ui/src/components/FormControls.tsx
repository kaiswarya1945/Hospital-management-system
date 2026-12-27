import React, { useId } from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, required, id, className = "", ...rest }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;

    return (
      <div className="shms-field">
        {label && (
          <label className="shms-label" htmlFor={inputId}>
            {label}
            {required && <span className="shms-required" aria-hidden="true">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          className={`shms-input ${error ? "shms-input--error" : ""} ${className}`.trim()}
          {...rest}
        />
        {hint && !error && <span id={hintId} className="shms-hint">{hint}</span>}
        {error && <span id={errorId} className="shms-error" role="alert">{error}</span>}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, required, id, options, placeholder, className = "", ...rest }, ref) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    const errorId = error ? `${selectId}-error` : undefined;

    return (
      <div className="shms-field">
        {label && (
          <label className="shms-label" htmlFor={selectId}>
            {label}
            {required && <span className="shms-required" aria-hidden="true">*</span>}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={errorId}
          className={`shms-select ${error ? "shms-input--error" : ""} ${className}`.trim()}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        {hint && !error && <span className="shms-hint">{hint}</span>}
        {error && <span id={errorId} className="shms-error" role="alert">{error}</span>}
      </div>
    );
  }
);
Select.displayName = "Select";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, required, id, className = "", ...rest }, ref) => {
    const autoId = useId();
    const textareaId = id ?? autoId;
    const errorId = error ? `${textareaId}-error` : undefined;

    return (
      <div className="shms-field">
        {label && (
          <label className="shms-label" htmlFor={textareaId}>
            {label}
            {required && <span className="shms-required" aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={errorId}
          className={`shms-textarea ${error ? "shms-input--error" : ""} ${className}`.trim()}
          {...rest}
        />
        {hint && !error && <span className="shms-hint">{hint}</span>}
        {error && <span id={errorId} className="shms-error" role="alert">{error}</span>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
