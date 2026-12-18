import { LogoMark } from "@/components/brand";
import { Spinner } from "@/components/ui";

/** Synchronous, deterministic fallback used while URL-dependent shell data streams in. */
export function DashboardFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <LogoMark className="h-12 w-12 animate-pulse" />
        <Spinner />
      </div>
    </div>
  );
}
