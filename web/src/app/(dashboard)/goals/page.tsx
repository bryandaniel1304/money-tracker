"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Target, Pencil, Trash2, Check } from "lucide-react";
import type { Goal } from "@/lib/types";

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState({ name: "", target_amount: "", current_amount: "", target_date: "" });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const { data } = await supabase.from("goals").select("*").eq("user_id", user.id);
      setGoals(data || []);
      setLoading(false);
    };
    init();
  }, []);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = {
      ...form,
      target_amount: Number(form.target_amount),
      current_amount: Number(form.current_amount || 0),
      target_date: form.target_date || null,
      user_id: user.id,
    };
    if (editing) {
      await supabase.from("goals").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("goals").insert(payload);
    }
    setDialogOpen(false);
    setEditing(null);
    const { data } = await supabase.from("goals").select("*").eq("user_id", user.id);
    setGoals(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus target ini?")) return;
    await supabase.from("goals").delete().eq("id", id);
    setGoals(goals.filter((g) => g.id !== id));
  };

  const handleAddFunds = async (goal: Goal, amount: number) => {
    const newAmount = Math.min(Number(goal.target_amount), Number(goal.current_amount) + amount);
    const isCompleted = newAmount >= Number(goal.target_amount);
    await supabase.from("goals").update({ current_amount: newAmount, is_completed: isCompleted }).eq("id", goal.id);
    setGoals(goals.map((g) => g.id === goal.id ? { ...g, current_amount: newAmount, is_completed: isCompleted } : g));
  };

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Target Tabungan</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: "", target_amount: "", current_amount: "", target_date: "" }); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {goals.map((g) => {
          const pct = Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100);
          return (
            <Card key={g.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Target size={20} className="text-primary" />
                    <p className="font-medium">{g.name}</p>
                    {g.is_completed && <Check size={16} className="text-emerald-500" />}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => handleAddFunds(g, 50000)} className="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary hover:bg-primary/20">+50rb</button>
                    <button onClick={() => { setEditing(g); setForm({ name: g.name, target_amount: String(g.target_amount), current_amount: String(g.current_amount), target_date: g.target_date || "" }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(g.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="h-3 rounded-full bg-secondary overflow-hidden mb-2">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatCurrency(Number(g.current_amount))}</span>
                  <span>{formatCurrency(Number(g.target_amount))} ({pct.toFixed(0)}%)</span>
                </div>
                {g.target_date && <p className="text-xs text-muted-foreground mt-1">Target: {formatDate(g.target_date)}</p>}
              </CardContent>
            </Card>
          );
        })}
        {goals.length === 0 && <p className="text-muted-foreground text-center col-span-2 py-10">Belum ada target tabungan</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Target" : "Tambah Target"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Nama Target" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="Target Jumlah" type="number" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value })} />
            <Input placeholder="Jumlah Saat Ini" type="number" value={form.current_amount} onChange={(e) => setForm({ ...form, current_amount: e.target.value })} />
            <Input type="date" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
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
