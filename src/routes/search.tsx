import { createFileRoute, redirect } from "@tanstack/react-router";

// Search now opens as a page above the home screen; old links keep their search text.
export const Route = createFileRoute("/search")({
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/",
      search: { panel: "search", ...(search.q ? { q: search.q } : {}) },
      statusCode: 301,
    });
  },
});
