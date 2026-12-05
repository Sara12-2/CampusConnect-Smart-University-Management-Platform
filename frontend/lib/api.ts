// frontend/lib/api.ts

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

/**
 * Get the API base URL.
 * - Uses NEXT_PUBLIC_API_URL if set (production)
 * - Falls back to localhost in development
 * - Throws in production if not configured
 */
export function getApiUrl(): string {
  if (API_URL) return API_URL;

  if (process.env.NODE_ENV === "development") {
    return "http://127.0.0.1:8000";
  }

  throw new Error(
    "NEXT_PUBLIC_API_URL is not set. Please configure your environment variables."
  );
}