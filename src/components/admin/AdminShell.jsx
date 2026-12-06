"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import "@/styles/admin.css";

const NAV = [
  { path: "/adminPanel", label: "Dashboard", icon: "nav-dashboard", exact: true },
  { path: "/adminPanel/upload", label: "Add Product", icon: "nav-add-product" },
  { path: "/adminPanel/allProducts", label: "All Products", icon: "nav-all-products", activeIcon: "nav-all-products-active", also: ["/adminPanel/updateProduct"] },
  { path: "/adminPanel/orders", label: "All Orders", icon: "nav-all-orders" },
  { path: "/adminPanel/queries", label: "User Queries", icon: "nav-queries" },
  { path: "/adminPanel/users", label: "Customers", icon: "nav-customers" },
  { path: "/adminPanel/categories", label: "Categories", icon: "nav-categories" },
  { path: "/adminPanel/manageNewArrivals", label: "New Arrivals", icon: "nav-new-arrivals" },
  { path: "/adminPanel/links", label: "NavLinks", icon: "nav-navlinks" },
  { path: "/adminPanel/productsWeOffer", label: "Products We Offer", icon: "nav-products-we-offer" },
];

const matches = (item, pathname) => {
  if (item.exact) return pathname === item.path;
  return [item.path, ...(item.also || [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
};

function Icon({ name, size = 20 }) {
  return <span className="adm-icon" style={{ "--icon": `url(/admin/${name}.svg)`, width: size, height: size }} aria-hidden="true" />;
}

function SearchForm() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const params = useSearchParams();
  const section = pathname.startsWith("/adminPanel/orders") ? "orders" : pathname.startsWith("/adminPanel/queries") ? "queries" : pathname.startsWith("/adminPanel/users") ? "users" : "products";
  const { target, placeholder, noun } = {
    orders: { target: "/adminPanel/orders", placeholder: "Search orders by ID, product, or status", noun: "orders" },
    queries: { target: "/adminPanel/queries", placeholder: "Search queries by name, phone, or message", noun: "queries" },
    users: { target: "/adminPanel/users", placeholder: "Search customers by name, email, or phone", noun: "customers" },
    products: { target: "/adminPanel/allProducts", placeholder: "Search products by name or category", noun: "products" },
  }[section];
  const [value, setValue] = useState(params.get("q") || "");
  useEffect(() => setValue(params.get("q") || ""), [params]);
  const submit = (event) => {
    event.preventDefault();
    const term = value.trim();
    router.push(term ? `${target}?q=${encodeURIComponent(term)}` : target);
  };
  return (
    <form className="adm-search" role="search" onSubmit={submit}>
      <img src="/admin/search-icon.svg" alt="" width="18" height="18" />
      <input type="search" aria-label={`Search ${noun}`} placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
    </form>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname() || "";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const current = NAV.find((item) => matches(item, pathname));
  const crumb = current?.label || (pathname.includes("updateProduct") ? "Update Product" : "Admin");

  return (
    <div className="adm">
      <aside className={`adm-sidebar${open ? " is-open" : ""}`} aria-label="Admin navigation">
        <div className="adm-sidebar-top">
          <div className="adm-brand">
            <img src="/admin/logo.png" alt="Kumar Fashion Store" width="203" height="36" />
            <span>ATELIER ADMIN</span>
          </div>
          <nav className="adm-nav">
            {NAV.map((item) => {
              const active = current === item;
              return (
                <Link key={item.path} href={item.path} className={`adm-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
                  <Icon name={active && item.activeIcon ? item.activeIcon : item.icon} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="adm-sidebar-bottom">
          <div className="adm-status"><i /> Sonipat Flagship Atelier</div>
          <a className="adm-live-link" href="/" target="_blank" rel="noreferrer">
            <span>View Live Store</span>
            <Icon name="external-link" size={18} />
          </a>
        </div>
      </aside>
      {open && <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className="adm-main">
        <header className="adm-topbar">
          <button type="button" className="adm-menu-button" aria-label="Open menu" onClick={() => setOpen(true)}><i className="bi bi-list" /></button>
          <div className="adm-crumbs"><span>Atelier Admin</span><i>/</i><b>{crumb}</b></div>
          <div className="adm-top-actions">
            <Suspense fallback={<div className="adm-search" />}><SearchForm /></Suspense>
            <Link href="/adminPanel/upload" className="adm-cta"><Icon name="plus" size={18} /><span>ADD PRODUCT</span></Link>
          </div>
        </header>
        <div className="adm-content">{children}</div>
      </div>
    </div>
  );
}
