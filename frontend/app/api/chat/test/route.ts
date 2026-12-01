// app/api/chat/test/route.ts
import { NextResponse } from "next/server";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${BACKEND_URL}/api/chat/test-connection`, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data: unknown = await res.json();
      return NextResponse.json({ ...(data as object), backendOnline: true });
    }

    return NextResponse.json(
      { connected: false, backendOnline: false, error: `Status ${res.status}` },
      { status: res.status }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        connected: false,
        backendOnline: false,
        error: "Backend is offline. Start the FastAPI server at " + BACKEND_URL,
        detail: message,
      },
      { status: 503 }
    );
  }
}