import { useEffect } from "react";
import { useNavigate } from "react-router";

/**
 * Hook to protect routes - redirects to login if not authenticated
 * This runs client-side only, so it works with SSR
 */
export function useRequireAuth() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication on client-side
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/", { replace: true });
    }
  }, [navigate]);
}

/**
 * Hook to redirect authenticated users away from auth pages
 * Redirects to assistant-management if already logged in
 * This runs client-side only, so it works with SSR
 */
export function useRedirectIfAuthenticated() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication on client-side
    const token = localStorage.getItem("token");

    if (token) {
      navigate("/assistant-management", { replace: true });
    }
  }, [navigate]);
}

/**
 * Checks if user is authenticated (for use in loaders)
 * Note: This won't work well with SSR, use useRequireAuth hook instead
 */
export function requireAuth() {
  // Check if we're in a browser environment (localStorage is only available client-side)
  if (typeof window === "undefined") {
    // On server, we can't check localStorage, so we'll let the client handle it
    // The client will redirect if needed
    return null;
  }

  const token = localStorage.getItem("token");

  if (!token) {
    throw new Response(null, {
      status: 302,
      headers: {
        Location: "/",
      },
    });
  }

  return null;
}

