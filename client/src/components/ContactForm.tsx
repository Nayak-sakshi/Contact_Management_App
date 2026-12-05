import { useState, type FormEvent } from "react";
import { Mail, Phone, User } from "lucide-react";
import type { Contact, ContactInput } from "../api";
import Modal from "./Modal";
import Avatar from "./Avatar";

type Errors = Partial<Record<keyof ContactInput, string>>;

function validate(v: ContactInput): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Name is required";
  if (!v.email.trim()) e.email = "Email is required";
  else if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = "That doesn't look like an email";
  if (!v.phone.trim()) e.phone = "Phone is required";
  else if (!/^[+()\d\s.-]{6,20}$/.test(v.phone.trim())) e.phone = "Use digits, spaces, + ( ) - only";
  return e;
}

export default function ContactForm({
  initial,
  onClose,
  onSave,
}: {
  initial?: Contact;
  onClose: () => void;
  onSave: (input: ContactInput) => Promise<void>;
}) {
  const [values, setValues] = useState<ContactInput>({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const set = (k: keyof ContactInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = { ...values, [k]: e.target.value };
    setValues(next);
    if (touched) setErrors(validate(next));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setServerError(null);
    try {
      await onSave({ name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim() });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not save the contact.");
      setBusy(false);
    }
  }

  const fields: { key: keyof ContactInput; label: string; icon: JSX.Element; type: string; placeholder: string }[] = [
    { key: "name", label: "Full name", icon: <User size={17} />, type: "text", placeholder: "Ada Lovelace" },
    { key: "email", label: "Email", icon: <Mail size={17} />, type: "email", placeholder: "ada@example.com" },
    { key: "phone", label: "Phone", icon: <Phone size={17} />, type: "tel", placeholder: "+91 98765 43210" },
  ];

  return (
    <Modal title={initial ? "Edit contact" : "New contact"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="modal__body">
        <div className="preview">
          <Avatar name={values.name || "?"} size={56} />
          <div>
            <strong>{values.name || "New contact"}</strong>
            <span>{values.email || "email@example.com"}</span>
          </div>
        </div>
        {fields.map((f) => (
          <label className="field" key={f.key}>
            <span>{f.label}</span>
            <div className={`input ${errors[f.key] ? "input--error" : ""}`}>
              {f.icon}
              <input
                type={f.type}
                value={values[f.key]}
                onChange={set(f.key)}
                placeholder={f.placeholder}
                aria-invalid={!!errors[f.key]}
              />
            </div>
            {errors[f.key] && <small className="field__error">{errors[f.key]}</small>}
          </label>
        ))}
        {serverError && (
          <p className="form-error" role="alert">
            {serverError}
          </p>
        )}
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn--primary" disabled={busy}>
            {busy && <span className="spinner" />}
            {initial ? "Save changes" : "Add contact"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
