"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, ChevronRight, X, Check, Pencil } from "lucide-react";
import Toast from "@/components/ui/Toast";

type MapelItem = { nama: string; guru: string[] };
type KelasItem = { id: string; nama: string; waliKelas: string; mapel: MapelItem[] };
type MapelOption = { nama: string; guruPengampu: string };

export default function MapelKelasPage() {
  const [data, setData] = useState<KelasItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cari, setCari] = useState<string>("");
  const [dipilih, setDipilih] = useState<KelasItem | null>(null);

  // Mode atur mapel
  const [editing, setEditing] = useState<boolean>(false);
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [mapelOptions, setMapelOptions] = useState<MapelOption[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [toast, setToast] = useState<boolean>(false);

  useEffect(() => {
    fetch("/api/kurikulum/mapel-kelas")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setData(d))
      .finally(() => setLoading(false));

    fetch("/api/mapel")
      .then((r) => r.json())
      .then((d) =>
        Array.isArray(d) &&
        setMapelOptions(
          d.map((m: any) => ({
            nama: m.nama,
            guruPengampu: Array.isArray(m.guruPengampu) ? m.guruPengampu.join(", ") : m.guruPengampu || "",
          }))
        )
      );
  }, []);

  function tutup() {
    setDipilih(null);
    setEditing(false);
    setError("");
  }

  // Tutup popup dengan tombol Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDipilih(null);
        setEditing(false);
        setError("");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tampil = data.filter((k) => k.nama.toLowerCase().includes(cari.toLowerCase()));

  function mulaiAtur() {
    if (!dipilih) return;
    setPilihan(dipilih.mapel.map((m) => m.nama));
    setError("");
    setEditing(true);
  }

  function togglePilihan(nama: string) {
    setPilihan((prev) => (prev.includes(nama) ? prev.filter((x) => x !== nama) : [...prev, nama]));
  }

  async function simpan() {
    if (!dipilih) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/kurikulum/mapel-kelas", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: dipilih.id, mapel: pilihan }),
      });
      const hasil = await res.json();
      if (!res.ok) {
        setError(hasil.error || "Gagal menyimpan");
      } else {
        setData((prev) => prev.map((k) => (k.id === hasil.id ? hasil : k)));
        setDipilih(hasil);
        setEditing(false);
        setToast(true);
      }
    } catch {
      setError("Terjadi kesalahan jaringan");
    }
    setSaving(false);
  }

  // Daftar pilihan: semua mapel + mapel kelas yang (mungkin) sudah tidak ada di data mapel
  const namaOptions = mapelOptions.map((m) => m.nama);
  const yatim = pilihan.filter((n) => !namaOptions.includes(n));
  const daftarEdit: MapelOption[] = [
    ...mapelOptions,
    ...yatim.map((n) => ({ nama: n, guruPengampu: "" })),
  ];

  return (
    <div>
      <h1 className="animate-fade-in-up text-3xl font-bold text-white">Mapel & Kelas</h1>
      <p className="animate-fade-in-up mt-2 text-muted" style={{ animationDelay: "40ms" }}>
        Pilih kelas untuk melihat dan mengatur mata pelajarannya.
      </p>

      <div className="mt-6 flex max-w-md items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3">
        <Search size={16} className="text-muted" />
        <input
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari kelas..."
          className="w-full bg-transparent text-sm text-gray-200 placeholder-gray-500 outline-none"
        />
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 text-muted">
          <Loader2 size={18} className="animate-spin" /> Memuat data...
        </div>
      ) : tampil.length === 0 ? (
        <p className="mt-8 text-muted">Kelas tidak ditemukan.</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tampil.map((k, idx) => (
            <button
              key={k.id}
              onClick={() => setDipilih(k)}
              className="animate-fade-in-up group flex items-center justify-between rounded-2xl border border-border bg-surface p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white/5"
              style={{ animationDelay: idx * 40 + "ms" }}
            >
              <div>
                <h3 className="text-xl font-bold text-white">{k.nama}</h3>
                <p className="mt-1 text-sm text-muted">Wali kelas: {k.waliKelas}</p>
                <span className="mt-3 inline-block rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
                  {k.mapel.length} mata pelajaran
                </span>
              </div>
              <ChevronRight
                size={22}
                className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary"
              />
            </button>
          ))}
        </div>
      )}

      {/* Popup mapel kelas */}
      {dipilih && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={tutup}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in-up flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-border bg-surface"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border p-6">
              <div>
                <h2 className="text-2xl font-bold text-white">{dipilih.nama}</h2>
                <p className="mt-1 text-sm text-muted">Wali kelas: {dipilih.waliKelas}</p>
              </div>
              <button
                onClick={tutup}
                aria-label="Tutup"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto p-6">
              {!editing ? (
                <>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-xs font-medium tracking-wide text-muted">
                      MATA PELAJARAN ({dipilih.mapel.length})
                    </p>
                    <button
                      onClick={mulaiAtur}
                      className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:bg-white/5"
                    >
                      <Pencil size={13} /> Atur Mapel
                    </button>
                  </div>
                  {dipilih.mapel.length === 0 ? (
                    <p className="text-sm text-muted">Belum ada mapel di kelas ini. Klik "Atur Mapel" untuk menambahkan.</p>
                  ) : (
                    <ul className="space-y-2">
                      {dipilih.mapel.map((m) => (
                        <li key={m.nama} className="rounded-xl bg-black/30 px-4 py-3">
                          <p className="text-sm font-medium text-gray-200">{m.nama}</p>
                          <p className="text-xs text-muted">
                            {m.guru.length > 0 ? m.guru.join(", ") : "Belum ada guru"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <>
                  <p className="mb-1 text-xs font-medium tracking-wide text-muted">
                    PILIH MATA PELAJARAN ({pilihan.length} dipilih)
                  </p>
                  <p className="mb-3 text-xs text-muted">Guru pengampu tiap mapel otomatis bisa mengakses kelas ini.</p>

                  <div className="space-y-2">
                    {daftarEdit.map((m) => {
                      const aktif = pilihan.includes(m.nama);
                      return (
                        <button
                          key={m.nama}
                          type="button"
                          onClick={() => togglePilihan(m.nama)}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            aktif ? "border-primary/50 bg-primary-soft" : "border-border hover:bg-white/5"
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              aktif ? "border-primary bg-primary text-bg" : "border-gray-500"
                            }`}
                          >
                            {aktif && <Check size={13} />}
                          </span>
                          <span className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">{m.nama}</p>
                            <p className="truncate text-xs text-muted">{m.guruPengampu || "Belum ada guru pengampu"}</p>
                          </span>
                        </button>
                      );
                    })}
                    {daftarEdit.length === 0 && (
                      <p className="text-sm text-muted">Belum ada mata pelajaran. Minta admin menambahkannya dulu.</p>
                    )}
                  </div>

                  {error && (
                    <p className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</p>
                  )}
                </>
              )}
            </div>

            {editing && (
              <div className="flex justify-end gap-3 border-t border-border p-5">
                <button
                  onClick={() => { setEditing(false); setError(""); }}
                  disabled={saving}
                  className="rounded-full border border-border px-5 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-white/5 disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  onClick={simpan}
                  disabled={saving}
                  className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-bg transition-transform hover:scale-105 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <Toast open={toast} onClose={() => setToast(false)} message="Mata pelajaran kelas berhasil disimpan" />
    </div>
  );
}