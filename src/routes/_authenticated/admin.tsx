import { createFileRoute } from "@tanstack/react-router";

import { AdminDesk } from "@/components/admin/AdminDesk";
import { isBookFilter, type BookFilter } from "@/lib/admin-desk";

export type AdminSearch = {
  tab?: "categories";
  show?: BookFilter;
  q?: string;
  cat?: string;
};

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): AdminSearch => {
    const out: AdminSearch = {};
    if (search["tab"] === "categories") out.tab = "categories";
    if (isBookFilter(search["show"]) && search["show"] !== "all") out.show = search["show"];
    if (typeof search["q"] === "string" && search["q"]) out.q = search["q"];
    if (typeof search["cat"] === "string" && search["cat"]) out.cat = search["cat"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Owner desk — NGESSI LIBRARY" },
      { name: "description", content: "Manage the NGESSI LIBRARY catalogue." },
      { property: "og:title", content: "Owner desk — NGESSI LIBRARY" },
      { property: "og:description", content: "Manage the NGESSI LIBRARY catalogue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminRoute,
});

function AdminRoute() {
  const { userId, userEmail } = Route.useRouteContext();
  return <AdminDesk userId={userId} userEmail={userEmail} />;
}
