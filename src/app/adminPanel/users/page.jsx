"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { db } from "@/firebaseConfig";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import "@/styles/admin.css";

const FILTERS = [["all", "All"], ["admins", "Admins"], ["customers", "Customers"]];
const created = (user) => {
  const value = user.createdAt;
  if (value?.seconds) return value.seconds * 1000;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

function Users() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const q = (useSearchParams().get("q") || "").trim().toLowerCase();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getAuth(), async (user) => {
      if (!user) {
        setIsAdmin(false);
        router.push("/apLogin");
        return;
      }
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().isAdmin) {
          setIsAdmin(true);
          const snapshot = await getDocs(collection(db, "users"));
          setUsers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        } else {
          setIsAdmin(false);
          router.push("/apLogin");
        }
      } catch (error) {
        console.error("Error loading customers:", error);
        setIsAdmin(false);
      } finally {
        setLoadingUsers(false);
      }
    });
    return unsubscribe;
  }, [router]);

  const counts = useMemo(() => ({
    all: users.length,
    admins: users.filter((u) => u.isAdmin).length,
    customers: users.filter((u) => !u.isAdmin).length,
  }), [users]);

  const visible = useMemo(() => {
    let items = users.filter((u) => (filter === "admins" ? u.isAdmin : filter === "customers" ? !u.isAdmin : true));
    if (q) items = items.filter((u) => [u.name, u.email, u.phone].filter(Boolean).some((t) => String(t).toLowerCase().includes(q)));
    const name = (u) => String(u.name || "").toLowerCase();
    const sorted = [...items];
    if (sort === "recent") sorted.sort((a, b) => created(b) - created(a));
    if (sort === "name-asc") sorted.sort((a, b) => name(a).localeCompare(name(b)));
    if (sort === "name-desc") sorted.sort((a, b) => name(b).localeCompare(name(a)));
    return sorted;
  }, [users, filter, sort, q]);

  return (
    <>
      <header className="adm-page-head is-split">
        <div>
          <h1>Customers</h1>
          <p>Manage registered customers, contact details, and admin roles.</p>
        </div>
        <span className="adm-meta"><img src="/admin/shield.svg" alt="" width="16" height="16" />Directory synced with Sonipat Flagship Atelier</span>
      </header>

      <div className="adm-toolbar is-plain">
        <div className="adm-pills is-outlined" role="group" aria-label="Filter customers">
          {FILTERS.map(([key, label]) => (
            <button type="button" key={key} className="adm-pill" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} ({counts[key]})</button>
          ))}
        </div>
        <label className="adm-status-filter">
          <span className="adm-label">Sort By</span>
          <span className="adm-select">
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort customers">
              <option value="recent">Recently Registered</option>
              <option value="name-asc">Name: A to Z</option>
              <option value="name-desc">Name: Z to A</option>
            </select>
            <img src="/admin/select-chevron.svg" alt="" />
          </span>
        </label>
      </div>

      {isAdmin === null || loadingUsers ? (
        <p className="adm-loading">Loading customers</p>
      ) : visible.length === 0 ? (
        <p className="adm-loading">{q ? `No customers match “${q}”.` : "No customers found."}</p>
      ) : (
        <div className="adm-customers">
          {visible.map((user) => {
            const photo = user.profilePhotoUrl?.length > 4 ? user.profilePhotoUrl : "";
            return (
              <article className={`adm-customer${user.isAdmin ? " is-admin" : ""}`} key={user.id}>
                <div>
                  <div className="adm-customer-top">
                    {photo ? (
                      <img className="adm-avatar is-photo" src={photo} alt="" width="56" height="56" loading="lazy" />
                    ) : (
                      <span className="adm-avatar"><img src="/admin/person.svg" alt="" width="28" height="28" /></span>
                    )}
                    {user.isAdmin && <span className="adm-admin-chip adm-label">Admin</span>}
                  </div>
                  <h2>{user.name || "Unnamed"}</h2>
                </div>
                <dl>
                  <dd title={user.email || ""}>{user.email || "-"}</dd>
                  <dd>{user.phone || "-"}</dd>
                </dl>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<p className="adm-loading">Loading customers</p>}>
      <Users />
    </Suspense>
  );
}
