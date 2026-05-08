import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { toCompanyCode } from "@/lib/company-code";
import { createAuthToken, setAuthCookie } from "@/lib/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { formatValidationError, loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: formatValidationError(parsed.error) }, { status: 400 });
  }

  await ensureIndexes();
  const db = await getDb();
  const companies = db.collection("companies");
  const users = db.collection("users");
  let company = await companies.findOne({ slug: parsed.data.companyCode });
  let user = company
    ? await users.findOne({
        companyId: company._id,
        email: parsed.data.email
      })
    : null;

  if (!user) {
    const legacyCompany = company || (await companies.findOne({ email: parsed.data.email }));
    const legacyCode = toCompanyCode(String(legacyCompany?.name || ""));

    if (
      legacyCompany &&
      legacyCode === parsed.data.companyCode &&
      legacyCompany.email === parsed.data.email &&
      typeof legacyCompany.passwordHash === "string"
    ) {
      const legacyPasswordMatches = await bcrypt.compare(
        parsed.data.password,
        legacyCompany.passwordHash
      );

      if (legacyPasswordMatches) {
        const now = new Date();
        await companies.updateOne(
          { _id: legacyCompany._id },
          { $set: { slug: parsed.data.companyCode, updatedAt: now } }
        );

        company = { ...legacyCompany, slug: parsed.data.companyCode };
        user = await users.findOne({
          companyId: legacyCompany._id,
          email: parsed.data.email
        });

        if (!user) {
          const userName = String(parsed.data.email).split("@")[0] || "Owner";
          const userResult = await users.insertOne({
            companyId: legacyCompany._id,
            name: userName,
            email: parsed.data.email,
            passwordHash: legacyCompany.passwordHash,
            role: "owner",
            createdAt: now,
            updatedAt: now
          });

          user = {
            _id: userResult.insertedId,
            companyId: legacyCompany._id,
            name: userName,
            email: parsed.data.email,
            passwordHash: legacyCompany.passwordHash,
            role: "owner",
            createdAt: now,
            updatedAt: now
          };
        }
      }
    }
  }

  if (!company) {
    return NextResponse.json({ error: "Invalid company, email, or password." }, { status: 401 });
  }

  if (!user || typeof user.passwordHash !== "string") {
    return NextResponse.json({ error: "Invalid company, email, or password." }, { status: 401 });
  }

  const passwordMatches = await bcrypt.compare(parsed.data.password, user.passwordHash);

  if (!passwordMatches) {
    return NextResponse.json({ error: "Invalid company, email, or password." }, { status: 401 });
  }

  const token = createAuthToken({
    companyId: company._id.toHexString(),
    companyName: String(company.name),
    companyCode: String(company.slug),
    userId: user._id.toHexString(),
    userName: String(user.name),
    email: String(user.email),
    role: user.role === "owner" ? "owner" : "member"
  });

  await setAuthCookie(token);

  return NextResponse.json({
    session: {
      company: {
        id: company._id.toHexString(),
        name: company.name,
        code: company.slug
      },
      user: {
        id: user._id.toHexString(),
        name: user.name,
        email: user.email,
        role: user.role === "owner" ? "owner" : "member"
      }
    }
  });
}
