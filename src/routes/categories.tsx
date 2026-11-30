import { createFileRoute, redirect } from "@tanstack/react-router";

// Categories now open as a page above the home screen; old links keep working.
export const Route = createFileRoute("/categories")({
  beforeLoad: () => {
    throw redirect({ to: "/", search: { panel: "shelves" }, statusCode: 301 });
  },
});
