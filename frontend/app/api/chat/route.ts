// app/api/chat/route.ts
import { NextResponse } from "next/server";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface ChatHistoryItem {
  role: string;
  content: string;
}

interface ChatRequestBody {
  message?: string;
  use_rag?: boolean;
  language?: string;
  history?: ChatHistoryItem[];
  session_id?: string;
  mode?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequestBody;

    const res = await fetch(`${BACKEND_URL}/api/chat/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: body.message ?? "",
        use_rag: body.use_rag !== false,
        language: body.language ?? "auto",
        history: Array.isArray(body.history) ? body.history : [],
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Backend responded with status ${res.status}` },
        { status: res.status }
      );
    }

    const data: unknown = await res.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Chat request failed", detail: message },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ status: "chat route active" });
}