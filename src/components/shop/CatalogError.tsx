import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { WifiOff } from "lucide-react";

/** Shown only when the library cannot be reached and nothing has been saved on this device. */
export function CatalogError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-8 py-24 text-center">
      <span className="glass flex h-16 w-16 items-center justify-center rounded-full">
        <WifiOff className="h-6 w-6" aria-hidden />
      </span>
      <h1 className="font-display mt-6 text-4xl leading-tight">The library is out of reach</h1>
      <p className="mt-3 max-w-xs text-sm text-muted-foreground">
        Connect to the internet once to bring the shelves onto this device. After that, you can
        browse without a connection.
      </p>
      <button
        type="button"
        onClick={() => {
          void queryClient.resetQueries();
          void router.invalidate();
          reset();
        }}
        className="mt-8 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-95"
      >
        Try again
      </button>
    </div>
  );
}
