export type CompanySession = {
  company: {
    id: string;
    name: string;
    code: string;
  };
  user: {
    id: string;
    name: string;
    email: string;
    role: "owner" | "member";
  };
};

export type InventoryItem = {
  id: string;
  inventoryId: string;
  name: string;
  description: string;
  stockQuantity: number;
  price: number;
  discontinued: boolean;
  createdAt: string;
  updatedAt: string;
};

export type InventoryListResponse = {
  items: InventoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
