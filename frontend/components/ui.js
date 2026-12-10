// Petits composants et styles réutilisés dans toutes les pages.

export const btnPrimary =
  "inline-flex items-center justify-center rounded-md bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60";
export const btnSecondary =
  "inline-flex items-center justify-center rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100";
export const btnDanger =
  "inline-flex items-center justify-center rounded-md border border-red-700 bg-white px-3 py-1.5 text-sm font-semibold text-red-800 hover:bg-red-50";
export const btnSmall =
  "inline-flex items-center justify-center rounded-md border border-slate-400 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 hover:bg-slate-100";

export const carte = "rounded-lg border border-slate-300 bg-white p-4 shadow-sm sm:p-6";
export const th = "px-3 py-2 text-left text-sm font-semibold text-slate-800";
export const td = "px-3 py-2 text-sm text-slate-900";

const champ = (erreur) =>
  `block w-full rounded-md border px-3 py-2 text-sm text-slate-900 bg-white ${
    erreur ? "border-red-700" : "border-slate-400"
  }`;

// Message d'erreur (rouge) ou de succès (vert), lu par les lecteurs d'écran
export function Alert({ type = "error", children }) {
  if (!children) return null;
  const styles =
    type === "success"
      ? "border-green-700 bg-green-50 text-green-900"
      : "border-red-700 bg-red-50 text-red-900";
  return (
    <div
      role={type === "success" ? "status" : "alert"}
      className={`rounded-md border-l-4 p-3 text-sm ${styles}`}
    >
      {children}
    </div>
  );
}

// Champ de saisie avec son label (obligatoire pour l'accessibilité)
export function Field({ id, label, error, className = "", ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-900">
        {label}
        {props.required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        className={champ(error)}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-erreur` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-erreur`} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

// Liste déroulante avec son label
export function SelectField({ id, label, error, children, className = "", ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-900">
        {label}
        {props.required && <span aria-hidden="true"> *</span>}
      </label>
      <select
        id={id}
        className={champ(error)}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-erreur` : undefined}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-erreur`} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
