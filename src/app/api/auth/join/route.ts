import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createAuthToken, setAuthCookie } from "@/lib/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { formatValidationError, joinCompanySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = joinCompanySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: formatValidationError(parsed.error) }, { status: 400 });
  }

  await ensureIndexes();
  const db = await getDb();
  const company = await db.collection("companies").findOne({ slug: parsed.data.companyCode });

  if (!company) {
    return NextResponse.json({ error: "Company workspace not found." }, { status: 404 });
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  try {
    const userResult = await db.collection("users").insertOne({
      companyId: company._id,
      name: parsed.data.userName,
      email: parsed.data.email,
      passwordHash,
      role: "member",
      createdAt: now,
      updatedAt: now
    });

    const token = createAuthToken({
      companyId: company._id.toHexString(),
      companyName: String(company.name),
      companyCode: String(company.slug),
      userId: userResult.insertedId.toHexString(),
      userName: parsed.data.userName,
      email: parsed.data.email,
      role: "member"
    });

    await setAuthCookie(token);

    return NextResponse.json(
      {
        session: {
          company: {
            id: company._id.toHexString(),
            name: company.name,
            code: company.slug
          },
          user: {
            id: userResult.insertedId.toHexString(),
            name: parsed.data.userName,
            email: parsed.data.email,
            role: "member"
          }
        }
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      Number(error.code) === 11000
    ) {
      return NextResponse.json({ error: "That user already exists for this company." }, { status: 409 });
    }

    throw error;
  }
}
