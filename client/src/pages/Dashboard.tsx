import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarPlus,
  Download,
  LayoutGrid,
  List,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Timer,
  Users,
  X,
  AtSign,
} from "lucide-react";
import { api, type Contact, type ContactInput } from "../api";
import { useAuth } from "../auth";
import { useToast } from "../toast";
import Avatar from "../components/Avatar";
import ContactForm from "../components/ContactForm";
import ConfirmDelete from "../components/ConfirmDelete";
import { ContactCard, ContactRow } from "../components/ContactCard";

type Sort = "recent" | "oldest" | "az" | "za";
type View = "grid" | "list";

const SORTS: { value: Sort; label: string }[] = [
  { value: "recent", label: "Recently added" },
  { value: "oldest", label: "Oldest first" },
  { value: "az", label: "Name A–Z" },
  { value: "za", label: "Name Z–A" },
];

function readPref<T extends string>(key: string, fallback: T): T {
  try {
    return (localStorage.getItem(key) as T) || fallback;
  } catch {
    return fallback;
  }
}
function writePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

function useCountdown(expSeconds: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, Math.floor(expSeconds - now / 1000));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
}

function exportCsv(contacts: Contact[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    "Name,Email,Phone,Added",
    ...contacts.map((c) => [c.name, c.email, c.phone, c.createdAt].map(esc).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `contacts-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Dashboard() {
  const { session, logout } = useAuth();
  const toast = useToast();
  const countdown = useCountdown(session!.exp);
  const user = session!.user;

  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>(() => readPref("ledger.sort", "recent"));
  const [view, setView] = useState<View>(() => readPref("ledger.view", "grid"));
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setContacts(await api.listContacts());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load contacts.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => writePref("ledger.sort", sort), [sort]);
  useEffect(() => writePref("ledger.view", view), [view]);

  // Keyboard shortcuts: "/" focuses search, "n" opens a new contact.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [role=dialog]") || e.metaKey || e.ctrlKey) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setEditing("new");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const visible = useMemo(() => {
    if (!contacts) return [];
    const q = query.trim().toLowerCase();
    const filtered = q
      ? contacts.filter((c) => [c.name, c.email, c.phone].some((v) => v.toLowerCase().includes(q)))
      : contacts;
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sort) {
        case "az":
          return a.name.localeCompare(b.name);
        case "za":
          return b.name.localeCompare(a.name);
        case "oldest":
          return a.createdAt.localeCompare(b.createdAt);
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
    return sorted;
  }, [contacts, query, sort]);

  const stats = useMemo(() => {
    const list = contacts ?? [];
    const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const domains = new Set(list.map((c) => c.email.split("@")[1]?.toLowerCase()).filter(Boolean));
    return {
      total: list.length,
      week: list.filter((c) => new Date(c.createdAt).getTime() >= weekAgo).length,
      domains: domains.size,
    };
  }, [contacts]);

  async function save(input: ContactInput) {
    if (editing === "new") {
      const created = await api.createContact(input);
      setContacts((all) => [created, ...(all ?? [])]);
      toast(`${created.name} added`);
    } else if (editing) {
      const updated = await api.updateContact(editing._id, input);
      setContacts((all) => (all ?? []).map((c) => (c._id === updated._id ? updated : c)));
      toast("Changes saved");
    }
    setEditing(null);
  }

  async function remove(contact: Contact) {
    try {
      await api.deleteContact(contact._id);
      setContacts((all) => (all ?? []).filter((c) => c._id !== contact._id));
      toast(`${contact.name} deleted`);
      setDeleting(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete.", "error");
    }
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast(`${label} copied`);
    } catch {
      toast("Clipboard isn't available here", "error");
    }
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark">L</span>
          <span>Ledger</span>
        </div>
        <div className="topbar__right">
          <span className="session-pill" title="Your sign-in expires when this reaches zero">
            <Timer size={14} /> {countdown}
          </span>
          <div className="user-chip">
            <Avatar name={user.username} size={32} />
            <div className="user-chip__text">
              <strong>{user.username}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <button className="icon-btn" onClick={() => logout()} aria-label="Sign out" title="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div>
            <p className="eyebrow">{greeting}, {user.username}</p>
            <h1>Your contacts</h1>
          </div>
          <button className="btn btn--primary" onClick={() => setEditing("new")}>
            <Plus size={18} /> New contact <kbd>N</kbd>
          </button>
        </section>

        <section className="stats">
          <div className="stat">
            <span className="stat__icon"><Users size={18} /></span>
            <div>
              <strong>{contacts ? stats.total : "—"}</strong>
              <span>Total contacts</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat__icon"><CalendarPlus size={18} /></span>
            <div>
              <strong>{contacts ? stats.week : "—"}</strong>
              <span>Added this week</span>
            </div>
          </div>
          <div className="stat">
            <span className="stat__icon"><AtSign size={18} /></span>
            <div>
              <strong>{contacts ? stats.domains : "—"}</strong>
              <span>Email domains</span>
            </div>
          </div>
        </section>

        <section className="toolbar">
          <div className="input input--search">
            <Search size={17} />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email or phone"
              aria-label="Search contacts"
            />
            {query ? (
              <button className="icon-btn icon-btn--ghost" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={15} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <div className="toolbar__group">
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="segmented" role="group" aria-label="View">
              <button className={view === "grid" ? "on" : ""} onClick={() => setView("grid")} aria-label="Grid view">
                <LayoutGrid size={16} />
              </button>
              <button className={view === "list" ? "on" : ""} onClick={() => setView("list")} aria-label="List view">
                <List size={16} />
              </button>
            </div>
            <button
              className="icon-btn"
              onClick={() => exportCsv(visible)}
              disabled={!visible.length}
              aria-label="Export CSV"
              title="Export visible contacts as CSV"
            >
              <Download size={16} />
            </button>
          </div>
        </section>

        {loadError ? (
          <div className="empty">
            <h3>Couldn't load your contacts</h3>
            <p className="muted">{loadError}</p>
            <button className="btn btn--ghost" onClick={load}>
              <RefreshCw size={16} /> Try again
            </button>
          </div>
        ) : !contacts ? (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div className="card card--skeleton" key={i}>
                <i className="sk sk--avatar" />
                <i className="sk sk--line" />
                <i className="sk sk--line sk--short" />
                <i className="sk sk--line sk--short" />
              </div>
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <div className="empty">
            <div className="empty__art" aria-hidden>
              <span /><span /><span />
            </div>
            <h3>Your address book is empty</h3>
            <p className="muted">Add the first person you want to keep in touch with.</p>
            <button className="btn btn--primary" onClick={() => setEditing("new")}>
              <Plus size={18} /> Add a contact
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            <h3>No matches for “{query}”</h3>
            <p className="muted">Try a different name, email or number.</p>
            <button className="btn btn--ghost" onClick={() => setQuery("")}>Clear search</button>
          </div>
        ) : (
          <>
            <p className="result-count">
              {visible.length} of {contacts.length} {contacts.length === 1 ? "contact" : "contacts"}
            </p>
            {view === "grid" ? (
              <div className="grid">
                {visible.map((c, i) => (
                  <ContactCard
                    key={c._id}
                    index={i}
                    contact={c}
                    query={query}
                    onEdit={() => setEditing(c)}
                    onDelete={() => setDeleting(c)}
                    onCopy={copy}
                  />
                ))}
              </div>
            ) : (
              <div className="table" role="table">
                <div className="row row--head" role="row">
                  <div role="columnheader">Name</div>
                  <div role="columnheader">Email</div>
                  <div role="columnheader">Phone</div>
                  <div role="columnheader" className="row__date">Added</div>
                  <div role="columnheader" />
                </div>
                {visible.map((c, i) => (
                  <ContactRow
                    key={c._id}
                    index={i}
                    contact={c}
                    query={query}
                    onEdit={() => setEditing(c)}
                    onDelete={() => setDeleting(c)}
                    onCopy={copy}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <button className="fab" onClick={() => setEditing("new")} aria-label="New contact">
        <Plus size={24} />
      </button>

      {editing && (
        <ContactForm
          initial={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
      {deleting && <ConfirmDelete contact={deleting} onClose={() => setDeleting(null)} onConfirm={() => remove(deleting)} />}
    </div>
  );
}
