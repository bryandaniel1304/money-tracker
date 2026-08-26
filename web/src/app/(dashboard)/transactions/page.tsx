"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Search, ArrowUpRight, ArrowDownRight, Pencil, Trash2, Sparkles } from "lucide-react";
import type { Transaction, Account, Category } from "@/lib/types";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [quickAddText, setQuickAddText] = useState("");
  const [parsingLoading, setParsingLoading] = useState(false);
  const [form, setForm] = useState({ account_id: "", category_id: "", type: "expense" as const, amount: "", description: "", transaction_date: new Date().toISOString().split("T")[0] });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      await loadData(user.id);
    };
    init();
  }, []);

  const loadData = async (userId: string) => {
    const [txRes, accRes, catRes] = await Promise.all([
      supabase.from("transactions").select("*, categories(*), accounts(*)").eq("user_id", userId).order("transaction_date", { ascending: false }).limit(100),
      supabase.from("accounts").select("*").eq("user_id", userId).eq("is_archived", false),
      supabase.from("categories").select("*").or(`user_id.eq.${userId},user_id.is.null`),
    ]);
    setTransactions(txRes.data || []);
    setAccounts(accRes.data || []);
    setCategories(catRes.data || []);
    if (accRes.data?.length && !form.account_id) {
      setForm((f) => ({ ...f, account_id: accRes.data![0].id }));
    }
    setLoading(false);
  };

  const handleQuickAdd = async () => {
    if (!quickAddText.trim()) return;
    setParsingLoading(true);
    try {
      const res = await supabase.functions.invoke("parse-transaction", { body: { text: quickAddText } });
      if (res.data) {
        setForm((f) => ({
          ...f,
          amount: String(res.data.amount),
          type: res.data.type,
          category_id: res.data.category_id,
          description: res.data.description,
          transaction_date: res.data.transaction_date,
        }));
        setDialogOpen(true);
      }
    } catch (err) { console.error(err); }
    setParsingLoading(false);
    setQuickAddText("");
  };

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = { ...form, amount: Number(form.amount), user_id: user.id, ai_categorized: false };

    if (editingTx) {
      await supabase.from("transactions").update(payload).eq("id", editingTx.id);
    } else {
      await supabase.from("transactions").insert(payload);
    }
    setDialogOpen(false);
    setEditingTx(null);
    setForm({ account_id: accounts[0]?.id || "", category_id: "", type: "expense", amount: "", description: "", transaction_date: new Date().toISOString().split("T")[0] });
    await loadData(user.id);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus transaksi ini?")) return;
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("transactions").delete().eq("id", id);
    if (user) await loadData(user.id);
  };

  const filtered = transactions.filter((tx) => {
    if (filterType !== "all" && tx.type !== filterType) return false;
    if (search && !tx.description?.toLowerCase().includes(search.toLowerCase()) && !tx.categories?.name?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transaksi</h1>
        <Button onClick={() => { setEditingTx(null); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah</Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
              <Input
                placeholder="Ketik natural: 'beli kopi 25rb', 'gaji bulanan 10jt'..."
                value={quickAddText}
                onChange={(e) => setQuickAddText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleQuickAdd()}
                className="pl-9"
              />
            </div>
            <Button onClick={handleQuickAdd} disabled={parsingLoading}>
              {parsingLoading ? "AI..." : "Parse"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Cari..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm">
          <option value="all">Semua</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
          <option value="transfer">Transfer</option>
        </select>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            {filtered.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-full ${tx.type === "income" ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                    {tx.type === "income" ? <ArrowUpRight size={16} className="text-emerald-500" /> : <ArrowDownRight size={16} className="text-red-500" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{tx.description || tx.categories?.name || "Transaksi"}</p>
                    <p className="text-xs text-muted-foreground">{tx.categories?.name} · {tx.accounts?.name} · {formatDate(tx.transaction_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${tx.type === "income" ? "text-emerald-500" : "text-red-500"}`}>
                    {tx.type === "income" ? "+" : "-"}{formatCurrency(Number(tx.amount))}
                  </span>
                  <button onClick={() => { setEditingTx(tx); setForm({ account_id: tx.account_id, category_id: tx.category_id || "", type: tx.type as any, amount: String(tx.amount), description: tx.description || "", transaction_date: tx.transaction_date }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
                  <button onClick={() => handleDelete(tx.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <p className="text-center text-muted-foreground py-10">Tidak ada transaksi</p>}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTx ? "Edit Transaksi" : "Tambah Transaksi"}</DialogTitle>
            <DialogDescription>Isi detail transaksi di bawah ini</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
              <option value="transfer">Transfer</option>
            </select>
            <Input placeholder="Jumlah" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input placeholder="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <select value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="">Pilih Kategori</option>
              {(form.type === "income" ? incomeCategories : expenseCategories).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input type="date" value={form.transaction_date} onChange={(e) => setForm({ ...form, transaction_date: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
              <Button onClick={handleSave}>Simpan</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
