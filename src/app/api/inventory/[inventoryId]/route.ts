import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentCompany } from "@/lib/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { InventoryDocument, toInventoryItem } from "@/lib/inventory";
import { formatValidationError, inventoryUpdateSchema } from "@/lib/validation";

type RouteParams = {
  params: Promise<{
    inventoryId: string;
  }>;
};

function getCompanyObjectId(companyId: string) {
  return ObjectId.isValid(companyId) ? new ObjectId(companyId) : null;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const company = await getCurrentCompany();
  const { inventoryId } = await params;

  if (!company) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const companyId = getCompanyObjectId(company.companyId);

  if (!companyId) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = inventoryUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: formatValidationError(parsed.error) }, { status: 400 });
  }

  await ensureIndexes();
  const db = await getDb();
  const updated = await db.collection<InventoryDocument>("inventory_items").findOneAndUpdate(
    {
      companyId,
      inventoryId: decodeURIComponent(inventoryId)
    },
    {
      $set: {
        ...parsed.data,
        updatedAt: new Date()
      }
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    return NextResponse.json({ error: "Inventory item not found." }, { status: 404 });
  }

  return NextResponse.json({ item: toInventoryItem(updated) });
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const company = await getCurrentCompany();
  const { inventoryId } = await params;

  if (!company) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const companyId = getCompanyObjectId(company.companyId);

  if (!companyId) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  await ensureIndexes();
  const db = await getDb();
  const result = await db.collection<InventoryDocument>("inventory_items").deleteOne({
    companyId,
    inventoryId: decodeURIComponent(inventoryId)
  });

  if (result.deletedCount === 0) {
    return NextResponse.json({ error: "Inventory item not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
