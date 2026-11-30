import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const iosNavigator = navigator as Navigator & { standalone?: boolean };
    const updateInstalled = () => setInstalled(standalone.matches || iosNavigator.standalone === true);
    updateInstalled();
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    standalone.addEventListener("change", updateInstalled);
    const beforeInstall = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
    };
    const onInstalled = () => {
      setPrompt(null);
      setInstalled(true);
      setInstructionsOpen(false);
    };
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      standalone.removeEventListener("change", updateInstalled);
    };
  }, []);
  if (installed) return null;
  return (
    <>
    <Button
      className="mb-5 w-full rounded-full"
      onClick={async () => {
        if (!prompt) {
          setInstructionsOpen(true);
          return;
        }
        try {
          await prompt.prompt();
          const choice = await prompt.userChoice;
          if (choice.outcome === "accepted") setInstalled(true);
        } catch {
          setInstructionsOpen(true);
        } finally {
          setPrompt(null);
        }
      }}
    >
      <Download aria-hidden /> Add to Home Screen
    </Button>
    <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add NGESSI to your home screen</DialogTitle>
          <DialogDescription>
            {ios
              ? "Open this website in Safari, tap Share, then choose Add to Home Screen and tap Add."
              : "Open this website in Chrome, tap the three-dot menu, then choose Add to Home screen or Install app."}
          </DialogDescription>
        </DialogHeader>
        <Button onClick={() => setInstructionsOpen(false)}>Done</Button>
      </DialogContent>
    </Dialog>
    </>
  );
}
