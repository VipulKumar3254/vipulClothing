"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/firebaseConfig";
import { collection, doc, getDocs, deleteDoc, updateDoc } from "firebase/firestore";
import toast from "react-hot-toast";
import "@/styles/admin.css";

export default function Links() {
  const [links, setLinks] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editedData, setEditedData] = useState({ name: "", path: "" });

  useEffect(() => {
    getDocs(collection(db, "admin", "links", "links"))
      .then((snapshot) => setLinks(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch((error) => { console.error("Error fetching links:", error); setLinks([]); });
  }, []);

  const handleDelete = async (link) => {
    if (!window.confirm(`Delete the "${link.name}" link?`)) return;
    try {
      await deleteDoc(doc(db, "admin", "links", "links", link.id));
      setLinks((prev) => prev.filter((item) => item.id !== link.id));
      toast.success("Link deleted");
    } catch (error) {
      console.error("Error deleting link:", error);
      toast.error("Could not delete the link");
    }
  };

  const handleEdit = (link) => {
    setEditingId(link.id);
    setEditedData({ name: link.name || "", path: link.path || "" });
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    try {
      await updateDoc(doc(db, "admin", "links", "links", editingId), editedData);
      setLinks((prev) => prev.map((link) => (link.id === editingId ? { ...link, ...editedData } : link)));
      setEditingId(null);
      toast.success("Link updated");
    } catch (error) {
      console.error("Error updating link:", error);
      toast.error("Could not update the link");
    }
  };

  const count = links?.length || 0;

  return (
    <>
      <header className="adm-page-head is-split">
        <div>
          <h1>Manage Navbar Links</h1>
          {links && <p className="adm-label">{count} {count === 1 ? "link" : "links"}</p>}
        </div>
        <Link href="/adminPanel/links/addLink" className="adm-cta is-large">
          <img src="/admin/add-link.svg" alt="" width="18" height="18" />
          <span>ADD NAVBAR LINK</span>
        </Link>
      </header>

      {links === null ? (
        <p className="adm-loading">Loading links</p>
      ) : links.length === 0 ? (
        <p className="adm-loading">No navbar links yet.</p>
      ) : (
        <div className="adm-linkgrid">
          {links.map((link) => (
            <article className="adm-card adm-linkcard" key={link.id}>
              {editingId === link.id ? (
                <form className="adm-link-edit" onSubmit={handleUpdate}>
                  <label>Name<input className="adm-input" type="text" value={editedData.name} onChange={(e) => setEditedData({ ...editedData, name: e.target.value })} required /></label>
                  <label>Path<input className="adm-input" type="text" value={editedData.path} onChange={(e) => setEditedData({ ...editedData, path: e.target.value })} required /></label>
                  <div className="adm-link-actions">
                    <button type="submit" className="adm-btn adm-btn-solid is-small">Save</button>
                    <button type="button" className="adm-btn adm-btn-plain is-small" onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <div className="adm-linkcard-top">
                      <h2>{link.name}</h2>
                      <a href={link.path} target="_blank" rel="noopener noreferrer" aria-label={`Open ${link.name}`}><img src="/admin/link-arrow.svg" alt="" width="12" height="12" /></a>
                    </div>
                    <p className="adm-link-path">{link.path}</p>
                  </div>
                  <div className="adm-link-actions is-footer">
                    <button type="button" className="adm-btn adm-btn-plain is-small" onClick={() => handleEdit(link)}><img src="/admin/edit.svg" alt="" width="16" height="16" />Edit</button>
                    <button type="button" className="adm-btn adm-btn-plain is-small is-danger" onClick={() => handleDelete(link)}><img src="/admin/delete.svg" alt="" width="16" height="16" />Delete</button>
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
