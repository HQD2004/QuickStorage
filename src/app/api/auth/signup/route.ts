import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ensureIndexes, getDb } from "@/lib/db";
import { createAuthToken, setAuthCookie } from "@/lib/auth";
import { formatValidationError, signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: formatValidationError(parsed.error) }, { status: 400 });
  }

  await ensureIndexes();
  const db = await getDb();
  const existingCompany = await db.collection("companies").findOne({ slug: parsed.data.companyCode });

  if (existingCompany) {
    return NextResponse.json({ error: "That company workspace already exists." }, { status: 409 });
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const companyResult = await db.collection("companies").insertOne({
    name: parsed.data.companyName,
    slug: parsed.data.companyCode,
    createdAt: now,
    updatedAt: now
  });

  const userResult = await db.collection("users").insertOne({
    companyId: companyResult.insertedId,
    name: parsed.data.userName,
    email: parsed.data.email,
    passwordHash,
    role: "owner",
    createdAt: now,
    updatedAt: now
  });

  const token = createAuthToken({
    companyId: companyResult.insertedId.toHexString(),
    companyName: parsed.data.companyName,
    companyCode: parsed.data.companyCode,
    userId: userResult.insertedId.toHexString(),
    userName: parsed.data.userName,
    email: parsed.data.email,
    role: "owner"
  });

  await setAuthCookie(token);

  return NextResponse.json(
    {
      session: {
        company: {
          id: companyResult.insertedId.toHexString(),
          name: parsed.data.companyName,
          code: parsed.data.companyCode
        },
        user: {
          id: userResult.insertedId.toHexString(),
          name: parsed.data.userName,
          email: parsed.data.email,
          role: "owner"
        }
      }
    },
    { status: 201 }
  );
}
