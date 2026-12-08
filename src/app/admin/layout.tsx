import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminSidebar from "./AdminSidebar";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Portal | cashearnpk",
  description: "cashearnpk administrative control center for deposits, withdrawals, and task orchestration.",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getCurrentUser();

  if (!admin || admin.role !== "ADMIN") {
    redirect("/login?redirect=/admin");
  }

  return (
    <div className="min-h-screen bg-background text-silver-100 flex flex-col lg:flex-row">
      <AdminSidebar adminEmail={admin.email} adminName={admin.name} />
      <main className="flex-1 lg:pl-64 min-h-screen flex flex-col overflow-x-hidden">
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
