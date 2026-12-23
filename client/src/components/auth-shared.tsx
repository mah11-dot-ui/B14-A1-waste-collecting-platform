"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui";
import { api, dashboardPathFor, setToken } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { User } from "@/lib/types";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

interface GoogleCredentialResponse {
  credential?: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { type?: string; shape?: string; theme?: string; text?: string; size?: string; logo_alignment?: string; width?: number }
          ) => void;
        };
      };
    };
  }
}

let googleScriptPromise: Promise<void> | null = null;

/** Loads the Google Identity Services script once, on demand. */
function loadGoogleScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        googleScriptPromise = null;
        reject(new Error("Could not load Google sign-in. Check your connection."));
      };
      document.head.appendChild(script);
    });
  }
  return googleScriptPromise;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-4.5 w-4.5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34 5.7 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34 5.7 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C41.4 35 44 30 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

/**
 * Google sign-in. When NEXT_PUBLIC_GOOGLE_CLIENT_ID is configured, Google's
 * official button is rendered and the ID token it returns is verified by the
 * backend. Without a client ID, the button explains what is missing.
 */
export function GoogleButton({ onMessage, disabled }: { onMessage: (message: string) => void; disabled?: boolean }) {
  const { setUser } = useAuth();
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [renderError, setRenderError] = useState("");

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        onMessage("Google did not return a credential.");
        return;
      }
      try {
        const data = await api<{ token: string; user: User }>("/api/auth/google", {
          method: "POST",
          body: { credential: response.credential },
        });
        setToken(data.token);
        setUser(data.user);
        router.push(dashboardPathFor(data.user.role));
      } catch (err) {
        onMessage(err instanceof Error ? err.message : "Google sign-in failed. Please try again.");
      }
    },
    [onMessage, router, setUser]
  );

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || disabled) return;
    let active = true;
    loadGoogleScript()
      .then(() => {
        if (!active || !buttonRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCredential });
        window.google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          shape: "pill",
          theme: "outline",
          text: "continue_with",
          size: "large",
          logo_alignment: "left",
          // Google needs a pixel width; never exceed the space the form gives us.
          width: Math.min(Math.max(buttonRef.current.clientWidth, 200), 380),
        });
      })
      .catch((err) => {
        if (active) setRenderError(err instanceof Error ? err.message : "Google sign-in could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [handleCredential, disabled]);

  if (GOOGLE_CLIENT_ID) {
    return (
      <div className="space-y-2">
        <div ref={buttonRef} className="flex h-11 w-full items-center justify-center overflow-hidden rounded-full" />
        {renderError && <Alert variant="error">{renderError}</Alert>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onMessage("Google sign-in is not configured: NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing.")}
      disabled={disabled}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-line bg-white text-sm font-semibold text-ink transition hover:border-forest/30 hover:bg-forest/[0.03] disabled:opacity-50"
    >
      <GoogleIcon /> Continue with Google
    </button>
  );
}

export function AuthMessage({ message }: { message: { type: "error" | "info"; text: string } | null }) {
  if (!message) return null;
  return <Alert variant={message.type === "error" ? "error" : "info"}>{message.text}</Alert>;
}
