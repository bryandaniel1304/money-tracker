"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { Category } from "@/lib/types";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: "", type: "expense", icon: "tag", color: "#6366f1" });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const { data } = await supabase.from("categories").select("*").or(`user_id.eq.${user.id},user_id.is.null`).order("is_default", { ascending: false });
      setCategories(data || []);
      setLoading(false);
    };
    init();
  }, []);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (editing) {
      await supabase.from("categories").update(form).eq("id", editing.id);
    } else {
      await supabase.from("categories").insert({ ...form, user_id: user.id });
    }
    setDialogOpen(false);
    setEditing(null);
    setForm({ name: "", type: "expense", icon: "tag", color: "#6366f1" });
    const { data } = await supabase.from("categories").select("*").or(`user_id.eq.${user.id},user_id.is.null`);
    setCategories(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus kategori ini?")) return;
    await supabase.from("categories").delete().eq("id", id);
    setCategories(categories.filter((c) => c.id !== id));
  };

  const expenseCats = categories.filter((c) => c.type === "expense");
  const incomeCats = categories.filter((c) => c.type === "income");

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  const renderList = (cats: Category[]) => (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {cats.map((c) => (
        <div key={c.id} className="flex items-center justify-between rounded-lg border p-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full" style={{ backgroundColor: c.color + "20" }}>
              <div className="flex h-full w-full items-center justify-center text-xs" style={{ color: c.color }}>●</div>
            </div>
            <span className="text-sm font-medium">{c.name}</span>
            {c.is_default && <span className="text-xs text-muted-foreground">Default</span>}
          </div>
          {!c.is_default && (
            <div className="flex gap-1">
              <button onClick={() => { setEditing(c); setForm({ name: c.name, type: c.type, icon: c.icon, color: c.color }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
              <button onClick={() => handleDelete(c.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
            </div>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kategori</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: "", type: "expense", icon: "tag", color: "#6366f1" }); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah</Button>
      </div>

      <Card><CardHeader className="pb-2"><h2 className="text-lg font-semibold">Pengeluaran</h2></CardHeader><CardContent>{renderList(expenseCats)}</CardContent></Card>
      <Card><CardHeader className="pb-2"><h2 className="text-lg font-semibold">Pemasukan</h2></CardHeader><CardContent>{renderList(incomeCats)}</CardContent></Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Kategori" : "Tambah Kategori"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Nama" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <div className="flex gap-2">
              <Input placeholder="Warna (hex)" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
              <div className="h-10 w-10 rounded-md border" style={{ backgroundColor: form.color }} />
            </div>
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
