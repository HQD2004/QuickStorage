import { ObjectId, WithId } from "mongodb";
import { InventoryItem } from "@/types/inventory";

export type InventoryDocument = {
  companyId: ObjectId;
  inventoryId: string;
  name: string;
  description: string;
  stockQuantity: number;
  price: number;
  discontinued?: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export function toInventoryItem(document: WithId<InventoryDocument>): InventoryItem {
  return {
    id: document._id.toHexString(),
    inventoryId: document.inventoryId,
    name: document.name,
    description: document.description,
    stockQuantity: document.stockQuantity,
    price: document.price,
    discontinued: Boolean(document.discontinued),
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString()
  };
}

export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
