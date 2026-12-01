// app/api/test-db/route.ts
import { NextResponse } from "next/server";
import pool from "@/lib/db";

interface DBTimeRow {
  now: string;
}

export async function GET() {
  try {
    const result = await pool.query<DBTimeRow>("SELECT NOW()");
    return NextResponse.json({
      success: true,
      message: "Database connected successfully!",
      time: result.rows[0]?.now ?? null,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Database connection error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed!",
        error: message,
      },
      { status: 500 }
    );
  }
}