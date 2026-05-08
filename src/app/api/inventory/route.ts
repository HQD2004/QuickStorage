import { Filter, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentCompany } from "@/lib/auth";
import { ensureIndexes, getDb } from "@/lib/db";
import { escapeRegex, InventoryDocument, toInventoryItem } from "@/lib/inventory";
import { formatValidationError, inventoryCreateSchema } from "@/lib/validation";

function getCompanyObjectId(companyId: string) {
  return ObjectId.isValid(companyId) ? new ObjectId(companyId) : null;
}

export async function GET(request: NextRequest) {
  const company = await getCurrentCompany();

  if (!company) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const companyId = getCompanyObjectId(company.companyId);

  if (!companyId) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  await ensureIndexes();
  const db = await getDb();
  const params = request.nextUrl.searchParams;
  const search = params.get("search")?.trim();
  const name = params.get("name")?.trim();
  const stock = params.get("stock")?.trim();
  const page = Math.max(Number(params.get("page") || 1), 1);
  const limit = Math.min(Math.max(Number(params.get("limit") || 50), 1), 100);

  const query: Filter<InventoryDocument> = { companyId };

  if (search) {
    query.inventoryId = { $regex: escapeRegex(search), $options: "i" };
  }

  if (name) {
    query.name = { $regex: escapeRegex(name), $options: "i" };
  }

  if (stock === "out") {
    query.stockQuantity = 0;
  } else if (stock === "low") {
    query.stockQuantity = { $gt: 0, $lte: 10 };
  } else if (stock === "available") {
    query.stockQuantity = { $gt: 10 };
  }

  const collection = db.collection<InventoryDocument>("inventory_items");
  const [items, total] = await Promise.all([
    collection
      .find(query)
      .sort({ updatedAt: -1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query)
  ]);

  return NextResponse.json({
    items: items.map(toInventoryItem),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1)
    }
  });
}

export async function POST(request: Request) {
  const company = await getCurrentCompany();

  if (!company) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const companyId = getCompanyObjectId(company.companyId);

  if (!companyId) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = inventoryCreateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: formatValidationError(parsed.error) }, { status: 400 });
  }

  await ensureIndexes();
  const db = await getDb();
  const now = new Date();

  try {
    const result = await db.collection<InventoryDocument>("inventory_items").insertOne({
      companyId,
      inventoryId: parsed.data.inventoryId,
      name: parsed.data.name,
      description: parsed.data.description,
      stockQuantity: parsed.data.stockQuantity,
      price: parsed.data.price,
      discontinued: parsed.data.discontinued,
      createdAt: now,
      updatedAt: now
    });

    return NextResponse.json(
      {
        item: {
          id: result.insertedId.toHexString(),
          inventoryId: parsed.data.inventoryId,
          name: parsed.data.name,
          description: parsed.data.description,
          stockQuantity: parsed.data.stockQuantity,
          price: parsed.data.price,
          discontinued: parsed.data.discontinued,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString()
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
      return NextResponse.json({ error: "Inventory ID already exists." }, { status: 409 });
    }

    throw error;
  }
}
