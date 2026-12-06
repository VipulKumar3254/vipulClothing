import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: "Admin Panel - Kumar Fashion Store",
  description: "Manage products, orders, and customers from the Admin Panel",
};

export default function AdminPanelLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
