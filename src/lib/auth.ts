import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

export const authCookieName = "inventoryflow_token";

export type AuthToken = {
  companyId: string;
  companyName: string;
  companyCode: string;
  userId: string;
  userName: string;
  email: string;
  role: "owner" | "member";
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return secret;
}

export function createAuthToken(payload: AuthToken) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyAuthToken(token: string): AuthToken | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());

    if (
      typeof decoded === "object" &&
      decoded !== null &&
      "companyId" in decoded &&
      "companyName" in decoded &&
      "companyCode" in decoded &&
      "userId" in decoded &&
      "userName" in decoded &&
      "email" in decoded &&
      "role" in decoded
    ) {
      return {
        companyId: String(decoded.companyId),
        companyName: String(decoded.companyName),
        companyCode: String(decoded.companyCode),
        userId: String(decoded.userId),
        userName: String(decoded.userName),
        email: String(decoded.email),
        role: decoded.role === "owner" ? "owner" : "member"
      };
    }

    return null;
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();

  cookieStore.set(authCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();

  cookieStore.set(authCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export async function getCurrentCompany() {
  const cookieStore = await cookies();
  const token = cookieStore.get(authCookieName)?.value;
  return token ? verifyAuthToken(token) : null;
}
