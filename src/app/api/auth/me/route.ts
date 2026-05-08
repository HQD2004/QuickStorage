import { NextResponse } from "next/server";
import { getCurrentCompany } from "@/lib/auth";

export async function GET() {
  const auth = await getCurrentCompany();

  if (!auth) {
    return NextResponse.json({ session: null }, { status: 401 });
  }

  return NextResponse.json({
    session: {
      company: {
        id: auth.companyId,
        name: auth.companyName,
        code: auth.companyCode
      },
      user: {
        id: auth.userId,
        name: auth.userName,
        email: auth.email,
        role: auth.role
      }
    }
  });
}
