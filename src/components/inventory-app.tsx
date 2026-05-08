"use client";

import {
  AlertTriangle,
  Building2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  LogOut,
  PackagePlus,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X
} from "lucide-react";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { toCompanyCode } from "@/lib/company-code";
import { CompanySession, InventoryItem, InventoryListResponse } from "@/types/inventory";

type AuthMode = "login" | "signup" | "join";

type ItemEditorState =
  | {
      mode: "create";
      item?: undefined;
    }
  | {
      mode: "edit";
      item: InventoryItem;
    };

type ItemForm = {
  inventoryId: string;
  name: string;
  description: string;
  stockQuantity: string;
  price: string;
  discontinued: boolean;
};

const emptyItemForm: ItemForm = {
  inventoryId: "",
  name: "",
  description: "",
  stockQuantity: "0",
  price: "0",
  discontinued: false
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

async function getApiError(response: Response) {
  const payload = await response.json().catch(() => null);
  return payload?.error || "Something went wrong.";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function InventoryApp() {
  const [session, setSession] = useState<CompanySession | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json().catch(() => null);

        if (mounted && response.ok) {
          setSession(data.session);
        }
      } finally {
        if (mounted) {
          setIsCheckingSession(false);
        }
      }
    }

    void loadSession();

    return () => {
      mounted = false;
    };
  }, []);

  if (isCheckingSession) {
    return <LoadingShell />;
  }

  if (!session) {
    return <AuthScreen onAuthenticated={setSession} />;
  }

  return <Dashboard session={session} onSessionExpired={() => setSession(null)} />;
}

function LoadingShell() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7f4] px-6">
      <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-soft">
        <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
        Loading QuickStorage
      </div>
    </main>
  );
}

function AppLogo({ className }: { className: string }) {
  return (
    <Image
      src="/open-box-logo.svg"
      alt=""
      width={96}
      height={96}
      className={className}
      aria-hidden="true"
      priority
      unoptimized
    />
  );
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: (session: CompanySession) => void }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [companyName, setCompanyName] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [hasEditedCompanyCode, setHasEditedCompanyCode] = useState(false);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLabel =
    mode === "login" ? "Log in" : mode === "signup" ? "Create company" : "Join company";

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
  }

  function handleCompanyNameChange(value: string) {
    setCompanyName(value);

    if (!hasEditedCompanyCode) {
      setCompanyCode(toCompanyCode(value));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const endpoint = mode === "join" ? "join" : mode;
    const response = await fetch(`/api/auth/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        companyName,
        companyCode,
        userName,
        email,
        password
      })
    });

    if (!response.ok) {
      setError(await getApiError(response));
      setIsSubmitting(false);
      return;
    }

    const data = await response.json();
    onAuthenticated(data.session);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7f4] px-4 py-8 sm:px-6">
      <div className="w-full max-w-md">
        <div className="mb-5 flex flex-col items-center text-center">
          <AppLogo className="h-24 w-24 rounded-md shadow-soft" />
          <h1 className="mt-4 text-4xl font-semibold tracking-normal text-slate-950 sm:text-5xl">QuickStorage</h1>
        </div>

        <section className="rounded-md border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
          <div className="mb-5 flex rounded-md border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={cn(
                "flex-1 rounded px-3 py-2 text-sm font-semibold transition",
                mode === "login" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-950"
              )}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={cn(
                "flex-1 rounded px-3 py-2 text-sm font-semibold transition",
                mode === "signup" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-950"
              )}
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => switchMode("join")}
              className={cn(
                "flex-1 rounded px-3 py-2 text-sm font-semibold transition",
                mode === "join" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-950"
              )}
            >
              Join
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" ? (
              <label className="block text-sm font-medium text-slate-700">
                Company name
                <input
                  value={companyName}
                  onChange={(event) => handleCompanyNameChange(event.target.value)}
                  required
                  minLength={2}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-950 shadow-sm transition placeholder:text-slate-400 focus:border-teal-600"
                  placeholder="Northwind Supply"
                />
              </label>
            ) : null}

            <label className="block text-sm font-medium text-slate-700">
              Company workspace
              <input
                value={companyCode}
                onChange={(event) => {
                  setCompanyCode(toCompanyCode(event.target.value));
                  setHasEditedCompanyCode(true);
                }}
                required
                minLength={2}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-950 shadow-sm transition placeholder:text-slate-400 focus:border-teal-600"
                placeholder="northwind-supply"
              />
            </label>

            {mode !== "login" ? (
              <label className="block text-sm font-medium text-slate-700">
                User name
                <input
                  value={userName}
                  onChange={(event) => setUserName(event.target.value)}
                  required
                  minLength={2}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-950 shadow-sm transition placeholder:text-slate-400 focus:border-teal-600"
                  placeholder="Alex Morgan"
                />
              </label>
            ) : null}

            <label className="block text-sm font-medium text-slate-700">
              User email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-950 shadow-sm transition placeholder:text-slate-400 focus:border-teal-600"
                placeholder="ops@example.com"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === "login" ? 1 : 8}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-950 shadow-sm transition placeholder:text-slate-400 focus:border-teal-600"
                placeholder={mode === "login" ? "Password" : "At least 8 characters"}
              />
            </label>

            {error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Building2 className="h-4 w-4" aria-hidden="true" />}
              {submitLabel}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

function Dashboard({
  session,
  onSessionExpired
}: {
  session: CompanySession;
  onSessionExpired: () => void;
}) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [error, setError] = useState("");
  const [editorState, setEditorState] = useState<ItemEditorState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const loadItems = useCallback(
    async (page = 1) => {
      setIsLoadingItems(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: String(pagination.limit)
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (nameFilter.trim()) {
        params.set("name", nameFilter.trim());
      }

      if (stockFilter !== "all") {
        params.set("stock", stockFilter);
      }

      const response = await fetch(`/api/inventory?${params.toString()}`);

      if (response.status === 401) {
        onSessionExpired();
        return;
      }

      if (!response.ok) {
        setError(await getApiError(response));
        setIsLoadingItems(false);
        return;
      }

      const data = (await response.json()) as InventoryListResponse;
      setItems(data.items);
      setPagination(data.pagination);
      setIsLoadingItems(false);
    },
    [nameFilter, onSessionExpired, pagination.limit, search, stockFilter]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadItems(1);
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [loadItems]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    onSessionExpired();
  }

  return (
    <main className="min-h-screen bg-[#f5f7f4]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <AppLogo className="h-10 w-10 shrink-0 rounded-md" />
            <div>
              <h1 className="text-lg font-semibold tracking-normal text-slate-950">QuickStorage</h1>
              <p className="text-sm text-slate-500">
                {session.company.name} · {session.user.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadItems(pagination.page)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-800"
              title="Refresh inventory"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setEditorState({ mode: "create" })}
              className="inline-flex items-center gap-2 rounded-md bg-teal-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <PackagePlus className="h-4 w-4" aria-hidden="true" />
              Add item
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-red-300 hover:text-red-700"
              title="Log out"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-soft">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-950 shadow-sm placeholder:text-slate-400 focus:border-teal-600"
                placeholder="Search inventory ID"
              />
            </div>

            <div className="relative min-w-0 flex-1">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={nameFilter}
                onChange={(event) => setNameFilter(event.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-950 shadow-sm placeholder:text-slate-400 focus:border-teal-600"
                placeholder="Filter item name"
              />
            </div>

            <select
              value={stockFilter}
              onChange={(event) => setStockFilter(event.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-teal-600"
              aria-label="Stock filter"
            >
              <option value="all">All stock</option>
              <option value="available">Available</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </div>

          {error ? (
            <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <InventoryTable
            items={items}
            isLoading={isLoadingItems}
            onEdit={(item) => setEditorState({ mode: "edit", item })}
            onDelete={setDeleteTarget}
          />

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadItems(Math.max(pagination.page - 1, 1))}
                disabled={pagination.page <= 1 || isLoadingItems}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
                title="Previous page"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => void loadItems(Math.min(pagination.page + 1, pagination.totalPages))}
                disabled={pagination.page >= pagination.totalPages || isLoadingItems}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
                title="Next page"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>

      <ItemEditorDialog
        state={editorState}
        onClose={() => setEditorState(null)}
        onSaved={() => {
          setEditorState(null);
          void loadItems(pagination.page);
        }}
      />

      <DeleteDialog
        item={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => {
          setDeleteTarget(null);
          void loadItems(pagination.page);
        }}
      />
    </main>
  );
}

function InventoryTable({
  items,
  isLoading,
  onEdit,
  onDelete
}: {
  items: InventoryItem[];
  isLoading: boolean;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}) {
  if (isLoading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700" aria-hidden="true" />
          Loading inventory
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center px-4 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-md bg-slate-100 text-slate-500">
          <PackagePlus className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm font-semibold text-slate-900">No inventory items found</p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-normal text-slate-500">
            <tr>
              <th className="px-4 py-3">Inventory ID</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {items.map((item) => (
              <tr key={item.id} className="transition hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                  {item.inventoryId}
                </td>
                <td className="px-4 py-3 font-medium text-slate-950">{item.name}</td>
                <td className="max-w-xs px-4 py-3 text-slate-600">
                  <span className="line-clamp-2">{item.description || "—"}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <StockBadge quantity={item.stockQuantity} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                  {currency.format(item.price)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <DiscontinuedBadge discontinued={item.discontinued} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(item.updatedAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-800"
                      title="Edit item"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:border-red-300 hover:text-red-700"
                      title="Delete item"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-100 md:hidden">
        {items.map((item) => (
          <div key={item.id} className="space-y-3 px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-slate-950">{item.name}</p>
                <p className="mt-1 break-words font-mono text-xs font-semibold text-slate-500">{item.inventoryId}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <StockBadge quantity={item.stockQuantity} />
                <DiscontinuedBadge discontinued={item.discontinued} />
              </div>
            </div>
            <p className="text-sm text-slate-600">{item.description || "—"}</p>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-slate-950">{currency.format(item.price)}</span>
              <span className="text-slate-500">{formatDate(item.updatedAt)}</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 shadow-sm"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function StockBadge({ quantity }: { quantity: number }) {
  const stockLabel = quantity === 0 ? "Out" : quantity <= 10 ? "Low" : "Ready";
  const stockClass =
    quantity === 0
      ? "border-red-200 bg-red-50 text-red-700"
      : quantity <= 10
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-teal-200 bg-teal-50 text-teal-800";

  return (
    <span className={cn("inline-flex min-w-24 items-center justify-between gap-2 rounded-md border px-2.5 py-1 text-xs font-semibold", stockClass)}>
      <span>{quantity.toLocaleString()}</span>
      <span>{stockLabel}</span>
    </span>
  );
}

function DiscontinuedBadge({ discontinued }: { discontinued: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-28 items-center justify-center rounded-md border px-2.5 py-1 text-xs font-semibold",
        discontinued
          ? "border-slate-300 bg-slate-100 text-slate-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      )}
    >
      {discontinued ? "Discontinued" : "Active"}
    </span>
  );
}

function ItemEditorDialog({
  state,
  onClose,
  onSaved
}: {
  state: ItemEditorState | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ItemForm>(emptyItemForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!state) {
      return;
    }

    if (state.mode === "edit") {
      setForm({
        inventoryId: state.item.inventoryId,
        name: state.item.name,
        description: state.item.description,
        stockQuantity: String(state.item.stockQuantity),
        price: String(state.item.price),
        discontinued: state.item.discontinued
      });
    } else {
      setForm(emptyItemForm);
    }

    setError("");
    setIsSubmitting(false);
  }, [state]);

  if (!state) {
    return null;
  }

  const activeState = state;
  const isEdit = activeState.mode === "edit";

  function updateField<Field extends keyof ItemForm>(field: Field, value: ItemForm[Field]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const payload = {
      ...(isEdit ? {} : { inventoryId: form.inventoryId }),
      name: form.name,
      description: form.description,
      stockQuantity: Number(form.stockQuantity),
      price: Number(form.price),
      discontinued: form.discontinued
    };

    const response = await fetch(
      activeState.mode === "edit"
        ? `/api/inventory/${encodeURIComponent(activeState.item.inventoryId)}`
        : "/api/inventory",
      {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
    );

    if (!response.ok) {
      setError(await getApiError(response));
      setIsSubmitting(false);
      return;
    }

    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 py-6">
      <div className="w-full max-w-2xl rounded-md border border-slate-200 bg-white shadow-soft" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold tracking-normal text-slate-950">
            {isEdit ? "Edit item" : "Add item"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 transition hover:text-slate-950"
            title="Close"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Inventory ID
              <input
                value={form.inventoryId}
                onChange={(event) => updateField("inventoryId", event.target.value)}
                required
                disabled={isEdit}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 shadow-sm placeholder:text-slate-400 focus:border-teal-600 disabled:bg-slate-100 disabled:text-slate-500"
                placeholder="SKU-1001"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Name
              <input
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 shadow-sm placeholder:text-slate-400 focus:border-teal-600"
                placeholder="Item name"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Stock
              <input
                type="number"
                min="0"
                step="1"
                value={form.stockQuantity}
                onChange={(event) => updateField("stockQuantity", event.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 shadow-sm focus:border-teal-600"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Price
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) => updateField("price", event.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 shadow-sm focus:border-teal-600"
              />
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Description
            <textarea
              value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              rows={4}
              className="mt-1 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 shadow-sm placeholder:text-slate-400 focus:border-teal-600"
              placeholder="Description"
            />
          </label>

          <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.discontinued}
              onChange={(event) => updateField("discontinued", event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              <span className="block font-semibold text-slate-900">Discontinued</span>
              <span className="mt-0.5 block text-slate-500">Mark this item as no longer available for regular inventory.</span>
            </span>
          </label>

          {error ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              Save item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteDialog({
  item,
  onClose,
  onDeleted
}: {
  item: InventoryItem | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (item) {
      setError("");
      setIsDeleting(false);
    }
  }, [item]);

  if (!item) {
    return null;
  }

  const activeItem = item;

  async function handleDelete() {
    setError("");
    setIsDeleting(true);

    const response = await fetch(`/api/inventory/${encodeURIComponent(activeItem.inventoryId)}`, {
      method: "DELETE"
    });

    if (!response.ok) {
      setError(await getApiError(response));
      setIsDeleting(false);
      return;
    }

    onDeleted();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 py-6">
      <div className="w-full max-w-md rounded-md border border-slate-200 bg-white shadow-soft" role="dialog" aria-modal="true">
        <div className="flex gap-3 px-5 py-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-normal text-slate-950">Delete item</h2>
            <p className="mt-1 break-words text-sm text-slate-600">
              {activeItem.inventoryId} · {activeItem.name}
            </p>
          </div>
        </div>

        {error ? (
          <div className="mx-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={isDeleting}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
