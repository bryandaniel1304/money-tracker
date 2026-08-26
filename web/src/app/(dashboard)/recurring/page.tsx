"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, RefreshCw, Pencil, Trash2 } from "lucide-react";
import type { RecurringTransaction, Account, Category } from "@/lib/types";

export default function RecurringPage() {
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [form, setForm] = useState({ account_id: "", category_id: "", amount: "", type: "expense", description: "", frequency: "monthly", next_occurrence: "", end_date: "" });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const [recRes, accRes, catRes] = await Promise.all([
        supabase.from("recurring_transactions").select("*, categories(*), accounts(*)").eq("user_id", user.id),
        supabase.from("accounts").select("*").eq("user_id", user.id).eq("is_archived", false),
        supabase.from("categories").select("*").or(`user_id.eq.${user.id},user_id.is.null`),
      ]);
      setRecurring(recRes.data || []);
      setAccounts(accRes.data || []);
      setCategories(catRes.data || []);
      setLoading(false);
    };
    init();
  }, []);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = { ...form, amount: Number(form.amount), user_id: user.id, end_date: form.end_date || null };
    if (editing) {
      await supabase.from("recurring_transactions").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("recurring_transactions").insert(payload);
    }
    setDialogOpen(false);
    setEditing(null);
    const { data } = await supabase.from("recurring_transactions").select("*, categories(*), accounts(*)").eq("user_id", user.id);
    setRecurring(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus transaksi berulang ini?")) return;
    await supabase.from("recurring_transactions").delete().eq("id", id);
    setRecurring(recurring.filter((r) => r.id !== id));
  };

  const toggleActive = async (r: RecurringTransaction) => {
    await supabase.from("recurring_transactions").update({ is_active: !r.is_active }).eq("id", r.id);
    setRecurring(recurring.map((x) => x.id === r.id ? { ...x, is_active: !x.is_active } : x));
  };

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transaksi Berulang</h1>
        <Button onClick={() => { setEditing(null); setForm({ account_id: accounts[0]?.id || "", category_id: "", amount: "", type: "expense", description: "", frequency: "monthly", next_occurrence: new Date().toISOString().split("T")[0], end_date: "" }); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah</Button>
      </div>

      <div className="space-y-3">
        {recurring.map((r) => (
          <Card key={r.id} className={!r.is_active ? "opacity-50" : ""}>
            <CardContent className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <RefreshCw size={18} className={r.type === "income" ? "text-emerald-500" : "text-red-500"} />
                <div>
                  <p className="font-medium">{r.description || r.categories?.name}</p>
                  <p className="text-xs text-muted-foreground">{r.accounts?.name} · {r.frequency} · Berikutnya: {formatDate(r.next_occurrence)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-medium ${r.type === "income" ? "text-emerald-500" : "text-red-500"}`}>
                  {r.type === "income" ? "+" : "-"}{formatCurrency(Number(r.amount))}
                </span>
                <button onClick={() => toggleActive(r)} className={`rounded-full px-2 py-0.5 text-xs ${r.is_active ? "bg-emerald-500/10 text-emerald-500" : "bg-muted text-muted-foreground"}`}>
                  {r.is_active ? "Aktif" : "Nonaktif"}
                </button>
                <button onClick={() => { setEditing(r); setForm({ account_id: r.account_id, category_id: r.category_id || "", amount: String(r.amount), type: r.type, description: r.description || "", frequency: r.frequency, next_occurrence: r.next_occurrence, end_date: r.end_date || "" }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
                <button onClick={() => handleDelete(r.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
              </div>
            </CardContent>
          </Card>
        ))}
        {recurring.length === 0 && <p className="text-muted-foreground text-center py-10">Belum ada transaksi berulang</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Tambah"} Transaksi Berulang</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <Input placeholder="Jumlah" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input placeholder="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <select value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="biweekly">2 Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
            </select>
            <Input type="date" value={form.next_occurrence} onChange={(e) => setForm({ ...form, next_occurrence: e.target.value })} />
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
