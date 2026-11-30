import { createFileRoute } from "@tanstack/react-router";

import { AdminDesk } from "@/components/admin/AdminDesk";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Owner desk — NGESSI LIBRARY" },
      { name: "description", content: "Manage the NGESSI LIBRARY catalogue." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminRoute,
});

function AdminRoute() {
  const { userId, userEmail } = Route.useRouteContext();
  return <AdminDesk userId={userId} userEmail={userEmail} />;
}
