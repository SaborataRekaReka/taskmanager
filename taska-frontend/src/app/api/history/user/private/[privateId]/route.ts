import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: { privateId: string } }
) {
  const privateId = params.privateId;
  
  try {
    const response = await fetch(`http://localhost:3001/history/user/private/${privateId}`);
    
    if (!response.ok) {
      return new NextResponse(null, { 
        status: response.status, 
        statusText: response.statusText 
      });
    }
    
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("API route error:", error);
    return new NextResponse(null, { status: 500, statusText: "Internal Server Error" });
  }
}
