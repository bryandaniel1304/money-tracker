"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Plus, Wallet, Pencil, Trash2 } from "lucide-react";
import type { Account } from "@/lib/types";

const ACCOUNT_TYPES = [
  { value: "checking", label: "Tabungan" },
  { value: "savings", label: "Deposito" },
  { value: "cash", label: "Tunai" },
  { value: "credit", label: "Kartu Kredit" },
  { value: "investment", label: "Investasi" },
  { value: "ewallet", label: "E-Wallet" },
];

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState({ name: "", type: "checking", balance: "", currency: "IDR" });
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const { data } = await supabase.from("accounts").select("*").eq("user_id", user.id).order("created_at");
      setAccounts(data || []);
      setLoading(false);
    };
    init();
  }, []);

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = { ...form, balance: Number(form.balance), user_id: user.id };
    if (editing) {
      await supabase.from("accounts").update(payload).eq("id", editing.id);
    } else {
      await supabase.from("accounts").insert(payload);
    }
    setDialogOpen(false);
    setEditing(null);
    setForm({ name: "", type: "checking", balance: "", currency: "IDR" });
    const { data } = await supabase.from("accounts").select("*").eq("user_id", user.id);
    setAccounts(data || []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus akun ini?")) return;
    await supabase.from("accounts").delete().eq("id", id);
    setAccounts(accounts.filter((a) => a.id !== id));
  };

  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Akun</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: "", type: "checking", balance: "", currency: "IDR" }); setDialogOpen(true); }}><Plus size={16} className="mr-2" /> Tambah Akun</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Total Saldo</CardTitle></CardHeader>
        <CardContent><p className="text-3xl font-bold">{formatCurrency(totalBalance)}</p></CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {accounts.map((a) => (
          <Card key={a.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Wallet size={20} className="text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{ACCOUNT_TYPES.find((t) => t.value === a.type)?.label}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(a); setForm({ name: a.name, type: a.type, balance: String(a.balance), currency: a.currency }); setDialogOpen(true); }} className="rounded p-1 hover:bg-muted"><Pencil size={14} /></button>
                  <button onClick={() => handleDelete(a.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
                </div>
              </div>
              <p className="mt-3 text-xl font-bold">{formatCurrency(Number(a.balance))}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Akun" : "Tambah Akun"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Nama Akun" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              {ACCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            {!editing && <Input placeholder="Saldo Awal" type="number" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} />}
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
