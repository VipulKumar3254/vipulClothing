"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import { useSearchParams } from "next/navigation";
import { db } from "@/firebaseConfig";
import toast from "react-hot-toast";
import "@/styles/admin.css";

const FILTERS = [["all", "All"], ["unsolved", "Pending"], ["solved", "Solved"]];

function UserQueries() {
  const [queries, setQueries] = useState(null);
  const [filter, setFilter] = useState("all");
  const q = (useSearchParams().get("q") || "").trim().toLowerCase();

  useEffect(() => {
    // Sorted here rather than with orderBy, which would hide messages saved without a timestamp.
    const sentAt = (item) => item.timestamp?.toMillis?.() || 0;
    getDocs(collection(db, "concerns"))
      .then((snap) => setQueries(snap.docs.map((d) => ({ id: d.id, ...d.data(), solved: d.data().solved || false })).sort((a, b) => sentAt(b) - sentAt(a))))
      .catch((error) => { console.error("Error fetching user queries:", error); setQueries([]); });
  }, []);

  const markAsSolved = async (id) => {
    try {
      await updateDoc(doc(db, "concerns", id), { solved: true });
      setQueries((prev) => prev.map((item) => (item.id === id ? { ...item, solved: true } : item)));
      toast.success("Marked as solved");
    } catch (error) {
      console.error("Error marking query as solved:", error);
      toast.error("Failed to mark as solved");
    }
  };

  const counts = useMemo(() => {
    const all = queries || [];
    return { all: all.length, solved: all.filter((x) => x.solved).length, unsolved: all.filter((x) => !x.solved).length };
  }, [queries]);

  const visible = useMemo(() => (queries || []).filter((item) => {
    if (filter === "solved" && !item.solved) return false;
    if (filter === "unsolved" && item.solved) return false;
    if (q) return [item.name, item.phone, item.query].filter(Boolean).some((t) => String(t).toLowerCase().includes(q));
    return true;
  }), [queries, filter, q]);

  return (
    <div className="adm-narrow">
      <header className="adm-page-head is-tight">
        <h1>User Queries</h1>
        <p>Review customer inquiries, support messages, and resolution status.</p>
      </header>

      <div className="adm-toolbar is-compact">
        <div className="adm-pills" role="group" aria-label="Filter queries by status">
          {FILTERS.map(([key, label]) => (
            <button type="button" key={key} className="adm-pill" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} ({counts[key]})</button>
          ))}
        </div>
        <label className="adm-status-filter">
          <span className="adm-label">Status</span>
          <span className="adm-select is-small">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Status">
              {FILTERS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <img src="/admin/select-chevron.svg" alt="" />
          </span>
        </label>
      </div>

      {queries === null ? (
        <p className="adm-loading">Loading queries</p>
      ) : visible.length === 0 ? (
        <p className="adm-loading">{q ? `No queries match “${q}”.` : "No user queries found."}</p>
      ) : (
        <div className="adm-queries">
          {visible.map((item) => (
            <article className="adm-card adm-query" key={item.id}>
              <div className="adm-query-head">
                <div className="adm-query-who">
                  <div className="adm-query-name">
                    <h2>{item.name}</h2>
                    {item.solved && <span className="adm-solved"><i />Solved</span>}
                  </div>
                  <p className="adm-query-phone"><img src="/admin/phone.svg" alt="" width="15" height="15" />{item.phone}</p>
                </div>
                <div className="adm-query-meta">
                  <time>{item.timestamp?.toDate ? item.timestamp.toDate().toLocaleString() : "No timestamp"}</time>
                  {!item.solved && <button type="button" className="adm-btn adm-btn-solid is-small" onClick={() => markAsSolved(item.id)}>Mark Solved</button>}
                </div>
              </div>
              <p className="adm-query-body">{item.query}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function UserQueriesPage() {
  return (
    <Suspense fallback={<p className="adm-loading">Loading queries</p>}>
      <UserQueries />
    </Suspense>
  );
}
