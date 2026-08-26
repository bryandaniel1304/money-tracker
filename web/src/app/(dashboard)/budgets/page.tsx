"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { Budget, Category } from "@/lib/types";

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [form, setForm] = useState({ category_id: "", amount: "", period: "monthly" });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      const [budRes, catRes, txRes] = await Promise.all([
        supabase.from("budgets").select("*, categories(*)").eq("user_id", user.id),
        supabase.from("categories").select("*").or(`user_id.eq.${user.id},user_id.is.null`).eq("type", "expense"),
        supabase.from("transactions").select("amount, category_id").eq("user_id", user.id).eq("type", "expense").gte("transaction_date", startOfMonth),
      ]);
      setBudgets(budRes.data || []);
      setCategories(catRes.data || []);
      setTransactions(txRes.data || []);
      setLoading(false);
    };
    init();
  }, []);

  const getSpent = (categoryId: string | null) =>
    transactions.filter((t) => t.category_id === categoryId).reduce((s, t) => s + Number(t.amount), 0);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = { ...form, amount: Number(form.amount), user_id: user.id };
    if (editing) {
      await supabase.from("budgets").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("budgets").insert(payload);
    }
    setDialogOpen(false);
    setEditing(null);
    const { data } = await supabase.from("budgets").select("*, categories(*)").eq("user_id", user.id);
    setBudgets(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus anggaran ini?")) return;
    await supabase.from("budgets").delete().eq("id", id);
    setBudgets(budgets.filter((b) => b.id !== id));
  };

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Anggaran</h1>
        <Button onClick={() => { setEditing(null); setForm({ category_id: "", amount: "", period: "monthly" }); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {budgets.map((b) => {
          const spent = getSpent(b.category_id);
          const pct = Math.min(100, (spent / Number(b.amount)) * 100);
          return (
            <Card key={b.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium">{b.categories?.name || "Total"}</p>
                    <p className="text-xs text-muted-foreground capitalize">{b.period}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(b); setForm({ category_id: b.category_id || "", amount: String(b.amount), period: b.period }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(b.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span>{formatCurrency(spent)}</span>
                  <span>{formatCurrency(Number(b.amount))}</span>
                </div>
                <div className="h-3 rounded-full bg-secondary overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : "bg-primary"}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-1 text-right">{pct.toFixed(0)}% terpakai</p>
              </CardContent>
            </Card>
          );
        })}
        {budgets.length === 0 && <p className="text-muted-foreground text-center col-span-2 py-10">Belum ada anggaran</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Anggaran" : "Tambah Anggaran"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="">Total (Semua Kategori)</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input placeholder="Jumlah Anggaran" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
            </select>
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
