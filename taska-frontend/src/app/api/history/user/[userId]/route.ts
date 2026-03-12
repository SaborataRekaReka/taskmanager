import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: { userId: string } }) {
  const { userId } = params;

  console.log("API route '/api/history/user/[userId]' triggered with userId =", userId);

  const apiUrl = process.env.BACKEND_URL || 'http://localhost:3001';

  console.log("Using apiUrl =", apiUrl);
  const fullUrl = `${apiUrl}/history/user/${userId}`;
  console.log("Full URL to fetch =", fullUrl);

  try {
    const response = await fetch(fullUrl, {
      headers: { 'Content-Type': 'application/json' },
    });
    console.log("Backend response status =", response.status);

    if (!response.ok) {
      throw new Error(`Failed to fetch history data: ${response.statusText}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("API route error (frontend route):", error);
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 });
  }
}
