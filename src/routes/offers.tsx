import { createFileRoute, redirect } from "@tanstack/react-router";

// Special offers now open as a page above the home screen; old links keep working.
export const Route = createFileRoute("/offers")({
  beforeLoad: () => {
    throw redirect({ to: "/", search: { panel: "offers" }, statusCode: 301 });
  },
});
