import { useId } from 'react';

/**
 * Campo de formulario reutilizable con etiqueta, ayuda y mensaje de error accesible.
 * Admite input (por defecto), select (as="select") y textarea (as="textarea").
 */
export default function FormField({ label, name, error, help, as = 'input', children, className = '', ...props }) {
  const id = useId();
  const Tag = as;
  const idError = `${id}-error`;
  return (
    <div className={`mb-3 ${className}`}>
      <label htmlFor={id} className="form-label fw-semibold">
        {label}
      </label>
      <Tag
        id={id}
        name={name}
        className={`${as === 'select' ? 'form-select' : 'form-control'}${error ? ' is-invalid' : ''}`}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? idError : undefined}
        {...props}
      >
        {children}
      </Tag>
      {help && !error && <div className="form-text">{help}</div>}
      {error && (
        <div id={idError} className="invalid-feedback d-block" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
