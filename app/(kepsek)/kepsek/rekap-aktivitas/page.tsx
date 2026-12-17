"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Calendar, Search, Download, ListFilter, Loader2 } from "lucide-react";
import { exportToExcel, exportToCSV } from "@/lib/export";
import DownloadRekapModal from "@/components/rekap-aktivitas/DownloadRekapModal";
import Toast from "@/components/ui/Toast";

type AktivitasGuru = { id: string; guruId: string; idGuru: string; namaGuru: string; jenis: string; keterangan: string; createdAt: string };
type AktivitasSiswa = { id: string; idSiswa: string; namaSiswa: string; kelas: string; jenis: string; keterangan: string; createdAt: string };

const jenisGuruOptions = ["Semua Aktivitas", "Upload Materi", "Membuat Assessment", "Mengedit Assessment", "Membuat Tugas", "Menilai Tugas"];
const jenisSiswaOptions = ["Semua Aktivitas", "Mengerjakan Assessment", "Melihat Materi", "Mengumpulkan Tugas", "Melihat Nilai"];

const jenisBadgeMap: Record<string, string> = {
  "Upload Materi": "bg-cyan-400/10 text-cyan-300",
  "Membuat Assessment": "bg-violet-400/10 text-violet-300",
  "Menilai Tugas": "bg-indigo-400/10 text-indigo-300",
  "Mengedit Assessment": "bg-rose-400/10 text-rose-300",
  "Membuat Tugas": "bg-amber-400/10 text-amber-300",
};
const jenisDotMap: Record<string, string> = {
  "Upload Materi": "bg-cyan-300",
  "Membuat Assessment": "bg-violet-300",
  "Menilai Tugas": "bg-indigo-300",
  "Mengedit Assessment": "bg-rose-300",
  "Membuat Tugas": "bg-amber-300",
};

const FILTER_AWAL = { periodeMulai: "", periodeSelesai: "", pilihOrang: "Semua", jenisFilter: "Semua Aktivitas" };

function formatTanggalWaktu(iso: string) {
  const d = new Date(iso);
  const tanggal = d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  const waktu = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  return { tanggal, waktu };
}

// tanggal dalam WIB, format YYYY-MM-DD
function toISODate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

export default function RekapAktivitasKepsekPage() {
  const [tab, setTab] = useState<"guru" | "siswa">("guru");
  const [loading, setLoading] = useState(true);

  const [aktivitasGuru, setAktivitasGuru] = useState<AktivitasGuru[]>([]);
  const [aktivitasSiswa, setAktivitasSiswa] = useState<AktivitasSiswa[]>([]);
  const [guruNames, setGuruNames] = useState<string[]>([]);
  const [siswaNames, setSiswaNames] = useState<string[]>([]);

  const [periodeMulai, setPeriodeMulai] = useState("");
  const [periodeSelesai, setPeriodeSelesai] = useState("");
  const [pilihOrang, setPilihOrang] = useState("Semua");
  const [jenisFilter, setJenisFilter] = useState("Semua Aktivitas");
  const [appliedFilter, setAppliedFilter] = useState(FILTER_AWAL);

  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [selected, setSelected] = useState<AktivitasGuru | null>(null);

  useEffect(() => {
    fetch("/api/kepsek/rekap")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setAktivitasGuru(d.aktivitasGuru ?? []);
        setAktivitasSiswa(d.aktivitasSiswa ?? []);
        setGuruNames(d.guruNames ?? []);
        setSiswaNames(d.siswaNames ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  function handleTampilkanRekap() {
    setAppliedFilter({ periodeMulai, periodeSelesai, pilihOrang, jenisFilter });
  }

  function handleSwitchTab(newTab: "guru" | "siswa") {
    setTab(newTab);
    setPilihOrang("Semua");
    setJenisFilter("Semua Aktivitas");
    setPeriodeMulai("");
    setPeriodeSelesai("");
    setAppliedFilter(FILTER_AWAL);
  }

  const filteredGuru = aktivitasGuru.filter((a) => {
    const tgl = toISODate(a.createdAt);
    return (
      (!appliedFilter.periodeMulai || tgl >= appliedFilter.periodeMulai) &&
      (!appliedFilter.periodeSelesai || tgl <= appliedFilter.periodeSelesai) &&
      (appliedFilter.pilihOrang === "Semua" || a.namaGuru === appliedFilter.pilihOrang) &&
      (appliedFilter.jenisFilter === "Semua Aktivitas" || a.jenis === appliedFilter.jenisFilter)
    );
  });

  const filteredSiswa = aktivitasSiswa.filter((a) => {
    const tgl = toISODate(a.createdAt);
    return (
      (!appliedFilter.periodeMulai || tgl >= appliedFilter.periodeMulai) &&
      (!appliedFilter.periodeSelesai || tgl <= appliedFilter.periodeSelesai) &&
      (appliedFilter.pilihOrang === "Semua" || a.namaSiswa === appliedFilter.pilihOrang) &&
      (appliedFilter.jenisFilter === "Semua Aktivitas" || a.jenis === appliedFilter.jenisFilter)
    );
  });

  function handleDownload(format: "xlsx" | "csv") {
    const isGuru = tab === "guru";
    const rows = isGuru
      ? filteredGuru.map((a) => {
          const { tanggal, waktu } = formatTanggalWaktu(a.createdAt);
          return { Waktu: `${tanggal} ${waktu}`, "ID Guru": a.idGuru, "Nama Guru": a.namaGuru, Aktivitas: a.jenis, Keterangan: a.keterangan };
        })
      : filteredSiswa.map((a) => {
          const { tanggal, waktu } = formatTanggalWaktu(a.createdAt);
          return { Waktu: `${tanggal} ${waktu}`, "ID Siswa": a.idSiswa, "Nama Siswa": a.namaSiswa, Kelas: a.kelas, Aktivitas: a.jenis, Keterangan: a.keterangan };
        });

    setShowDownloadModal(false);
    if (rows.length === 0) return;

    const filename = isGuru ? "rekap-aktivitas-guru" : "rekap-aktivitas-siswa";
    const sheetName = isGuru ? "Aktivitas Guru" : "Aktivitas Siswa";
    if (format === "xlsx") exportToExcel(rows, sheetName, filename);
    else exportToCSV(rows, filename);
    setToastOpen(true);
  }

  const labelOrang = tab === "guru" ? "Guru" : "Siswa";
  const jumlahTampil = tab === "guru" ? filteredGuru.length : filteredSiswa.length;
  const jumlahTotal = tab === "guru" ? aktivitasGuru.length : aktivitasSiswa.length;

  return (
    <div>
      <h1 className="animate-fade-in-up text-2xl font-semibold text-white">Aktivitas {labelOrang}</h1>
      <p className="animate-fade-in-up mt-1 text-muted" style={{ animationDelay: "60ms" }}>
        Gunakan filter untuk menampilkan aktivitas {labelOrang.toLowerCase()} yang ingin direkap.
      </p>

      <div className="animate-fade-in-up mt-6 inline-flex gap-1 rounded-2xl border border-border bg-surface p-1.5" style={{ animationDelay: "100ms" }}>
        {(["guru", "siswa"] as const).map((t) => (
          <button
            key={t}
            onClick={() => handleSwitchTab(t)}
            className={`rounded-xl px-5 py-2 text-sm font-medium transition-colors ${tab === t ? "bg-primary text-bg" : "text-gray-400 hover:text-gray-200"}`}
          >
            Aktivitas {t === "guru" ? "Guru" : "Siswa"}
          </button>
        ))}
      </div>

      <div className="animate-fade-in-up mt-5 rounded-2xl border border-border bg-surface p-6" style={{ animationDelay: "140ms" }}>
        <div className="mb-5 flex items-center gap-2 text-sm font-medium text-white">
          <ListFilter size={16} /> Parameter Filter
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium tracking-wide text-muted">PERIODE MULAI</label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={periodeMulai}
                onChange={(e) => setPeriodeMulai(e.target.value)}
                type="date"
                className="w-full rounded-xl border border-border bg-black/30 py-2.5 pl-9 pr-3 text-sm text-gray-200 outline-none focus:border-primary/50 [color-scheme:dark]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium tracking-wide text-muted">PERIODE SELESAI</label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={periodeSelesai}
                onChange={(e) => setPeriodeSelesai(e.target.value)}
                type="date"
                className="w-full rounded-xl border border-border bg-black/30 py-2.5 pl-9 pr-3 text-sm text-gray-200 outline-none focus:border-primary/50 [color-scheme:dark]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium tracking-wide text-muted">PILIH {labelOrang.toUpperCase()}</label>
            <div className="relative">
              <select
                value={pilihOrang}
                onChange={(e) => setPilihOrang(e.target.value)}
                className="w-full appearance-none rounded-xl border border-border bg-black/30 px-3 py-2.5 text-sm text-gray-200 outline-none focus:border-primary/50"
              >
                <option value="Semua">Semua {labelOrang}</option>
                {(tab === "guru" ? guruNames : siswaNames).map((n) => (<option key={n} value={n}>{n}</option>))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium tracking-wide text-muted">JENIS AKTIVITAS</label>
            <div className="relative">
              <select
                value={jenisFilter}
                onChange={(e) => setJenisFilter(e.target.value)}
                className="w-full appearance-none rounded-xl border border-border bg-black/30 px-3 py-2.5 text-sm text-gray-200 outline-none focus:border-primary/50"
              >
                {(tab === "guru" ? jenisGuruOptions : jenisSiswaOptions).map((j) => (<option key={j} value={j}>{j}</option>))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
            </div>
          </div>
        </div>

        <button
          onClick={handleTampilkanRekap}
          className="mt-5 flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-bg transition-transform hover:scale-105"
        >
          <Search size={15} /> Tampilkan Rekap
        </button>
      </div>

      <div className="animate-fade-in-up mt-5 overflow-hidden rounded-2xl border border-border bg-surface" style={{ animationDelay: "180ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
          <div>
            <p className="font-semibold text-white">Hasil Rekap Aktivitas {labelOrang}</p>
            <p className="mt-0.5 text-sm text-muted">Menampilkan data aktivitas {labelOrang.toLowerCase()} berdasarkan filter yang dipilih.</p>
          </div>
          <button
            onClick={() => setShowDownloadModal(true)}
            className="flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm text-gray-300 transition-colors hover:bg-white/5"
          >
            <Download size={15} /> Download Rekap
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted">
            <Loader2 size={18} className="animate-spin" /> Memuat data...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th className="px-6 py-4 font-medium">Waktu</th>
                  <th className="px-6 py-4 font-medium">ID {labelOrang}</th>
                  <th className="px-6 py-4 font-medium">Nama {labelOrang}</th>
                  {tab === "siswa" && <th className="px-6 py-4 font-medium">Kelas</th>}
                  <th className="px-6 py-4 font-medium">Aktivitas</th>
                  <th className="px-6 py-4 font-medium">Keterangan</th>
                  {tab === "guru" && <th className="px-6 py-4 font-medium">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {tab === "guru"
                  ? filteredGuru.map((a) => {
                      const { tanggal, waktu } = formatTanggalWaktu(a.createdAt);
                      return (
                        <tr key={a.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-6 py-4">
                            <p className="text-white">{tanggal}</p>
                            <p className="text-xs text-muted">{waktu}</p>
                          </td>
                          <td className="px-6 py-4 text-primary">{a.idGuru}</td>
                          <td className="px-6 py-4 font-medium text-white">{a.namaGuru}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${jenisBadgeMap[a.jenis] ?? "bg-white/10 text-gray-300"}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${jenisDotMap[a.jenis] ?? "bg-gray-400"}`} />
                              {a.jenis}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-300">{a.keterangan}</td>
                          <td className="px-6 py-4">
                            <button
                              onClick={() => setSelected(a)}
                              className="whitespace-nowrap rounded-full border border-border px-4 py-1.5 text-xs font-medium text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
                            >
                              Lihat Aktivitas
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  : filteredSiswa.map((a) => {
                      const { tanggal, waktu } = formatTanggalWaktu(a.createdAt);
                      return (
                        <tr key={a.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-white/[0.02]">
                          <td className="whitespace-nowrap px-6 py-4">
                            <p className="text-white">{tanggal}</p>
                            <p className="text-xs text-muted">{waktu}</p>
                          </td>
                          <td className="px-6 py-4 text-gray-300">{a.idSiswa}</td>
                          <td className="px-6 py-4 font-medium text-white">{a.namaSiswa}</td>
                          <td className="px-6 py-4 text-gray-300">{a.kelas}</td>
                          <td className="px-6 py-4 text-gray-300">{a.jenis}</td>
                          <td className="px-6 py-4 text-gray-300">{a.keterangan}</td>
                        </tr>
                      );
                    })}
                {jumlahTampil === 0 && (
                  <tr>
                    <td colSpan={tab === "guru" ? 6 : 6} className="px-6 py-16 text-center text-muted">
                      Tidak ada data aktivitas {labelOrang.toLowerCase()} untuk filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-5 text-sm text-muted">
        Menampilkan {jumlahTampil} dari {jumlahTotal} entri
      </p>

      <DownloadRekapModal
        open={showDownloadModal}
        onClose={() => setShowDownloadModal(false)}
        onConfirm={handleDownload}
        title={`Download Rekap Aktivitas ${labelOrang}`}
      />

      <Toast open={toastOpen} onClose={() => setToastOpen(false)} message="Rekap Berhasil didownload" />

      {selected && <DetailModal aktivitas={selected} allData={aktivitasGuru} onClose={() => setSelected(null)} />}
    </div>
  );
}

function DetailModal({ aktivitas, allData, onClose }: { aktivitas: AktivitasGuru; allData: AktivitasGuru[]; onClose: () => void }) {
  const riwayat = allData.filter((a) => a.guruId === aktivitas.guruId).slice(0, 5);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-[#1a1c22] p-8" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-2xl font-bold text-heading">Detail Aktivitas Guru</h3>

        <p className="mb-3 mt-6 text-xs font-semibold tracking-wide text-primary">RINGKASAN GURU</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-black/30 px-4 py-3">
            <p className="text-xs text-muted">Nama Guru</p>
            <p className="mt-1 font-semibold text-white">{aktivitas.namaGuru}</p>
          </div>
          <div className="rounded-xl bg-black/30 px-4 py-3">
            <p className="text-xs text-muted">ID Guru</p>
            <p className="mt-1 font-semibold text-white">{aktivitas.idGuru}</p>
          </div>
        </div>

        <p className="mb-3 mt-6 text-xs font-semibold tracking-wide text-primary">RIWAYAT AKTIVITAS TERAKHIR</p>
        <div className="max-h-64 space-y-4 overflow-y-auto pr-1">
          {riwayat.map((r) => {
            const { tanggal, waktu } = formatTanggalWaktu(r.createdAt);
            return (
              <div key={r.id} className="flex items-start gap-3">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gray-500" />
                <div>
                  <p className="text-sm font-medium text-white">{r.jenis} - {r.keterangan}</p>
                  <p className="mt-0.5 text-xs text-muted">{tanggal}, {waktu}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end border-t border-border pt-5">
          <button onClick={onClose} className="rounded-full border border-border px-6 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-white/5">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}