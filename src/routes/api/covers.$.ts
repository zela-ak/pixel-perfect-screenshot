import { createFileRoute } from "@tanstack/react-router";

// Book covers are public images kept in private storage; this route is the only way they are
// served, and it can read nothing but the covers bucket.
export const Route = createFileRoute("/api/covers/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[A-Za-z0-9_\-./]+$/.test(path) || path.includes("..")) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("covers").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data.stream(), {
          headers: {
            "content-type": data.type || "image/webp",
            "cache-control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
