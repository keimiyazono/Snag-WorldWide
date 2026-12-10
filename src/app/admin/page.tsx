import { io } from "next/cache";
import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAdminSession } from "@/lib/auth";

async function AdminGate() {
  await io();
  const session = await getAdminSession();
  return (
    <AdminDashboardClient
      initialAuthenticated={Boolean(session)}
      initialEmail={session?.email}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
          Verifying Admin Session...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
