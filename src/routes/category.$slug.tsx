import { createFileRoute, redirect } from "@tanstack/react-router";

// A category now opens as a page above the home screen; old links keep working.
export const Route = createFileRoute("/category/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/", search: { panel: `shelf-${params.slug}` }, statusCode: 301 });
  },
});
