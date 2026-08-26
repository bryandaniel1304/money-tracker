"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/store";
import { Moon, Sun, User, CreditCard, Download, Trash2 } from "lucide-react";
import type { Profile } from "@/lib/types";

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [currency, setCurrency] = useState("IDR");
  const [saving, setSaving] = useState(false);
  const { theme, setTheme } = useAppStore();
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) {
        setProfile(data);
        setFullName(data.full_name || "");
        setCurrency(data.currency);
      }
      setLoading(false);
    };
    init();
  }, []);

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    await supabase.from("profiles").update({ full_name: fullName, currency }).eq("id", profile.id);
    setProfile({ ...profile, full_name: fullName, currency });
    setSaving(false);
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Hapus akun ini? Tindakan ini tidak dapat dibatalkan.")) return;
    if (!confirm("Apakah Anda benar-benar yakin? Semua data akan dihapus.")) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.auth.admin.deleteUser(user.id);
      await supabase.auth.signOut();
      router.push("/login");
    }
  };

  const toggleTheme = (newTheme: "light" | "dark" | "system") => {
    setTheme(newTheme);
    if (newTheme === "dark") document.documentElement.classList.add("dark");
    else if (newTheme === "light") document.documentElement.classList.remove("dark");
    else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.toggle("dark", prefersDark);
    }
  };

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Pengaturan</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User size={18} /> Profil</CardTitle>
          <CardDescription>Kelola informasi profil Anda</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Nama Lengkap</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">Mata Uang</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="IDR">IDR - Rupiah Indonesia</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="MYR">MYR - Ringgit Malaysia</option>
              <option value="SGD">SGD - Singapore Dollar</option>
            </select>
          </div>
          <Button onClick={handleSaveProfile} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
            Tampilan
          </CardTitle>
          <CardDescription>Atur tema aplikasi</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {(["light", "dark", "system"] as const).map((t) => (
              <button
                key={t}
                onClick={() => toggleTheme(t)}
                className={`rounded-md border px-4 py-2 text-sm capitalize ${theme === t ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}
              >
                {t === "light" ? "Terang" : t === "dark" ? "Gelap" : "Sistem"}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Download size={18} /> Ekspor Data</CardTitle>
          <CardDescription>Unduh data keuangan Anda</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const { data } = await supabase.from("transactions").select("*, categories(name), accounts(name)").eq("user_id", user.id);
            if (!data) return;
            const csv = [
              "Tanggal,Jenis,Jumlah,Kategori,Akun,Deskripsi",
              ...data.map((t) => `${t.transaction_date},${t.type},${t.amount},${t.categories?.name || ""},${t.accounts?.name || ""},${t.description || ""}`)
            ].join("\n");
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "transactions.csv";
            a.click();
          }}>
            <Download size={16} className="mr-2" /> Unduh CSV
          </Button>
        </CardContent>
      </Card>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive"><Trash2 size={18} /> Hapus Akun</CardTitle>
          <CardDescription>Hapus akun dan semua data secara permanen</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={handleDeleteAccount}>
            <Trash2 size={16} className="mr-2" /> Hapus Akun Saya
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
