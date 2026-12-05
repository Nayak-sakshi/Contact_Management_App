import { Copy, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import type { Contact } from "../api";
import Avatar from "./Avatar";
import Highlight from "./Highlight";

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

interface Props {
  contact: Contact;
  query: string;
  onEdit: () => void;
  onDelete: () => void;
  onCopy: (value: string, label: string) => void;
  index: number;
}

export function ContactCard({ contact: c, query, onEdit, onDelete, onCopy, index }: Props) {
  return (
    <article className="card" style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}>
      <div className="card__top">
        <Avatar name={c.name} size={52} />
        <div className="card__actions">
          <button className="icon-btn" onClick={onEdit} aria-label={`Edit ${c.name}`} title="Edit">
            <Pencil size={15} />
          </button>
          <button className="icon-btn icon-btn--danger" onClick={onDelete} aria-label={`Delete ${c.name}`} title="Delete">
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      <h3 className="card__name">
        <Highlight text={c.name} query={query} />
      </h3>
      <ul className="card__meta">
        <li>
          <Mail size={15} />
          <a href={`mailto:${c.email}`}>
            <Highlight text={c.email} query={query} />
          </a>
          <button className="copy" onClick={() => onCopy(c.email, "Email")} aria-label="Copy email" title="Copy">
            <Copy size={13} />
          </button>
        </li>
        <li>
          <Phone size={15} />
          <a href={`tel:${c.phone.replace(/\s/g, "")}`}>
            <Highlight text={c.phone} query={query} />
          </a>
          <button className="copy" onClick={() => onCopy(c.phone, "Phone")} aria-label="Copy phone" title="Copy">
            <Copy size={13} />
          </button>
        </li>
      </ul>
      <p className="card__date">Added {formatDate(c.createdAt)}</p>
    </article>
  );
}

export function ContactRow({ contact: c, query, onEdit, onDelete, onCopy }: Props) {
  return (
    <div className="row" role="row">
      <div className="row__who" role="cell">
        <Avatar name={c.name} size={36} />
        <strong>
          <Highlight text={c.name} query={query} />
        </strong>
      </div>
      <div className="row__cell" role="cell">
        <a href={`mailto:${c.email}`}>
          <Highlight text={c.email} query={query} />
        </a>
        <button className="copy" onClick={() => onCopy(c.email, "Email")} aria-label="Copy email">
          <Copy size={13} />
        </button>
      </div>
      <div className="row__cell" role="cell">
        <a href={`tel:${c.phone.replace(/\s/g, "")}`}>
          <Highlight text={c.phone} query={query} />
        </a>
        <button className="copy" onClick={() => onCopy(c.phone, "Phone")} aria-label="Copy phone">
          <Copy size={13} />
        </button>
      </div>
      <div className="row__cell row__date" role="cell">
        {formatDate(c.createdAt)}
      </div>
      <div className="row__actions" role="cell">
        <button className="icon-btn" onClick={onEdit} aria-label={`Edit ${c.name}`}>
          <Pencil size={15} />
        </button>
        <button className="icon-btn icon-btn--danger" onClick={onDelete} aria-label={`Delete ${c.name}`}>
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}
