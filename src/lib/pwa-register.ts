const SW_URL = "/sw.js";
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const LOVABLE_HOSTS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PROJECT_ID = "03fc1cb7-deb5-4fcb-889f-de597e2f2950";
const DELEGATED_PREVIEW_HOSTS: string[] = [];

function isPreviewHost(hostname: string): boolean {
  const label = hostname.split(".")[0] ?? "";
  const onLovable = LOVABLE_HOSTS.some((suffix) => hostname.endsWith(suffix));
  if (onLovable && PREVIEW_LABEL.test(label)) return true;
  if (onLovable && label === `project--${PROJECT_ID}-dev`) return true;
  if (DELEGATED_PREVIEW_HOSTS.includes(hostname)) return true;
  if (hostname === "lovableproject.com" || hostname.endsWith(".lovableproject.com")) return true;
  if (hostname === "lovableproject-dev.com" || hostname.endsWith(".lovableproject-dev.com"))
    return true;
  if (hostname === "beta.lovable.dev" || hostname.endsWith(".beta.lovable.dev")) return true;
  return false;
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppWorkers() {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((r) => {
        const script = r.active?.scriptURL ?? r.waiting?.scriptURL ?? r.installing?.scriptURL;
        return script ? new URL(script).pathname === SW_URL : false;
      })
      .map((r) => r.unregister()),
  );
}

async function rememberPage(registration: ServiceWorkerRegistration, path: string) {
  try {
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    if (!(await cache.match(path))) await cache.add(path);
  } catch {
    // Saving the page is best-effort.
  }
}

/** The only place the offline worker is registered; never in previews, iframes or dev. */
export async function registerOfflineSupport(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const hostname = window.location.hostname.toLowerCase();
  const refused =
    !import.meta.env.PROD ||
    inIframe() ||
    isPreviewHost(hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";

  if (refused) {
    await unregisterAppWorkers().catch(() => {});
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    await navigator.serviceWorker.ready;
    await rememberPage(registration, "/");
    if (window.location.pathname !== "/") await rememberPage(registration, window.location.pathname);
  } catch {
    // Without the worker the app still runs online and from the saved catalogue.
  }
}
