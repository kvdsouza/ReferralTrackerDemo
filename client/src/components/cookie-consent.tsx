import { useEffect, useRef, useState } from "react";
import { Cookie, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { useCookieConsent } from "@/hooks/use-cookie-consent";

export function CookieConsent() {
  const { consent, saveConsent, storageNotice } = useCookieConsent();
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState(false);
  const [bannerHeight, setBannerHeight] = useState(0);
  const banner = useRef<HTMLElement>(null);
  const dialogOpener = useRef<Element | null>(null);
  const settingsTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!banner.current) return;
    const observer = new ResizeObserver(([entry]) => setBannerHeight(entry.target.getBoundingClientRect().height));
    observer.observe(banner.current);
    return () => observer.disconnect();
  }, [consent]);

  function changeOpen(next: boolean) {
    if (next) {
      setPreferences(consent?.preferences ?? false);
    }
    setOpen(next);
  }

  function choose(allowPreferences: boolean) {
    saveConsent(allowPreferences);
    setOpen(false);
    // The banner (and its focused action) unmounts once a choice is made.
    window.requestAnimationFrame(() => settingsTrigger.current?.focus({ preventScroll: true }));
  }

  return (
    <>
      <Dialog open={open} onOpenChange={changeOpen}>
        <footer className="border-t bg-background px-6 py-4 text-center text-sm text-muted-foreground">
          <DialogTrigger asChild>
            <button ref={settingsTrigger} type="button" onClick={(event) => { dialogOpener.current = event.currentTarget; }}
              className="rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Cookie settings
            </button>
          </DialogTrigger>
          <p role="status" className="mt-2" aria-live="polite">{storageNotice}</p>
        </footer>
        <DialogContent
          className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = dialogOpener.current instanceof HTMLElement && dialogOpener.current.isConnected
              ? dialogOpener.current : settingsTrigger.current;
            target?.focus({ preventScroll: true });
          }}
        >
          <DialogHeader>
            <DialogTitle>Cookie preferences</DialogTitle>
            <DialogDescription>
              You control optional cookies. Rejecting them does not prevent you from using ReferralTrack.
              Change or withdraw your choice here at any time.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 text-sm">
            <section className="rounded-lg border p-4" aria-labelledby="necessary-title">
              <div className="flex items-center justify-between gap-4">
                <h3 id="necessary-title" className="font-semibold">Strictly necessary</h3>
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> Always on</span>
              </div>
              <p className="mt-2 text-muted-foreground">
                The first-party connect.sid session cookie keeps you signed in (browser session).
                We also store your cookie choice in this browser’s local storage for 180 days.
                These are needed for sign-in and remembering your privacy choices.
              </p>
            </section>
            <section className="rounded-lg border p-4">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="preference-cookies" className="font-semibold">Preference cookies</label>
                <Switch id="preference-cookies" checked={preferences} onCheckedChange={setPreferences} aria-describedby="preferences-description" />
              </div>
              <p id="preferences-description" className="mt-2 text-muted-foreground">
                Allow the first-party sidebar:state cookie to remember sidebar layout for up to 7 days
                where a sidebar is available. Off by default; deleted when you withdraw permission.
              </p>
            </section>
            <p className="text-muted-foreground">
              This demo does not use advertising cookies or third-party analytics trackers.
              Referral reports are generated from account activity stored on the server, not tracking cookies.
              This control does not delete account or referral records.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:flex-wrap sm:space-x-0">
            <Button variant="outline" onClick={() => choose(false)}>Reject optional</Button>
            <Button variant="outline" onClick={() => choose(true)}>Accept all</Button>
            <Button onClick={() => choose(preferences)}>Save preferences</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!consent && (
        <>
          <div style={{ height: bannerHeight }} aria-hidden="true" />
          <section ref={banner} aria-labelledby="cookie-banner-title" aria-describedby="cookie-banner-description"
            className="fixed inset-x-0 bottom-0 z-40 max-h-[80dvh] overflow-y-auto border-t bg-background p-5 shadow-lg sm:p-6">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <h2 id="cookie-banner-title" className="flex items-center gap-2 text-lg font-semibold"><Cookie className="h-5 w-5 text-primary" aria-hidden="true" /> Your privacy, your choice</h2>
                <p id="cookie-banner-description" className="mt-2 text-sm text-muted-foreground">
                  We use essential storage to keep you signed in and remember your cookie choices.
                  With your permission, preference cookies can remember your layout.
                  Optional cookies stay off until you choose. No advertising or third-party analytics cookies.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
                <Button variant="outline" onClick={(event) => {
                  dialogOpener.current = event.currentTarget;
                  changeOpen(true);
                }}>Customise</Button>
                <Button variant="outline" onClick={() => choose(false)}>Reject optional</Button>
                <Button variant="outline" onClick={() => choose(true)}>Accept all</Button>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
