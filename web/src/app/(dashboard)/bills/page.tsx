"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, CalendarClock, Pencil, Trash2, Check, Circle } from "lucide-react";
import type { Bill, Category } from "@/lib/types";

export default function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [form, setForm] = useState({ name: "", amount: "", due_date: "", recurrence: "monthly", category_id: "", reminder_days_before: "3" });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const [billRes, catRes] = await Promise.all([
        supabase.from("bills").select("*, categories(*)").eq("user_id", user.id).order("due_date"),
        supabase.from("categories").select("*").or(`user_id.eq.${user.id},user_id.is.null`),
      ]);
      setBills(billRes.data || []);
      setCategories(catRes.data || []);
      setLoading(false);
    };
    init();
  }, []);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = { ...form, amount: Number(form.amount), reminder_days_before: Number(form.reminder_days_before), category_id: form.category_id || null, user_id: user.id };
    if (editing) {
      await supabase.from("bills").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("bills").insert(payload);
    }
    setDialogOpen(false);
    setEditing(null);
    const { data } = await supabase.from("bills").select("*, categories(*)").eq("user_id", user.id);
    setBills(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus tagihan ini?")) return;
    await supabase.from("bills").delete().eq("id", id);
    setBills(bills.filter((b) => b.id !== id));
  };

  const togglePaid = async (b: Bill) => {
    await supabase.from("bills").update({ is_paid: !b.is_paid }).eq("id", b.id);
    setBills(bills.map((x) => x.id === b.id ? { ...x, is_paid: !x.is_paid } : x));
  };

  const sorted = [...bills].sort((a, b) => {
    if (a.is_paid !== b.is_paid) return a.is_paid ? 1 : -1;
    return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
  });

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tagihan</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: "", amount: "", due_date: "", recurrence: "monthly", category_id: "", reminder_days_before: "3" }); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah</Button>
      </div>

      <div className="space-y-3">
        {sorted.map((b) => {
          const isOverdue = !b.is_paid && new Date(b.due_date) < new Date();
          return (
            <Card key={b.id} className={b.is_paid ? "opacity-50" : ""}>
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <button onClick={() => togglePaid(b)}>
                    {b.is_paid ? <Check size={20} className="text-emerald-500" /> : <Circle size={20} className="text-muted-foreground" />}
                  </button>
                  <CalendarClock size={18} className={isOverdue ? "text-red-500" : "text-muted-foreground"} />
                  <div>
                    <p className={`font-medium ${b.is_paid ? "line-through" : ""}`}>{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Jatuh tempo: {formatDate(b.due_date)} · {b.recurrence} · {b.categories?.name || "Tanpa kategori"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-medium">{formatCurrency(Number(b.amount))}</span>
                  <button onClick={() => { setEditing(b); setForm({ name: b.name, amount: String(b.amount), due_date: b.due_date, recurrence: b.recurrence, category_id: b.category_id || "", reminder_days_before: String(b.reminder_days_before) }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
                  <button onClick={() => handleDelete(b.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {bills.length === 0 && <p className="text-muted-foreground text-center py-10">Belum ada tagihan</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Tambah"} Tagihan</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Nama Tagihan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="Jumlah" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            <select value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="one-time">Sekali</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
            </select>
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="">Tanpa Kategori</option>
              {categories.filter((c) => c.type === "expense").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input placeholder="Hari pengingat sebelum jatuh tempo" type="number" value={form.reminder_days_before} onChange={(e) => setForm({ ...form, reminder_days_before: e.target.value })} />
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
