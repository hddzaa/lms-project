import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import Kelas from "@/models/Kelas";
import Guru from "@/models/Guru";
import { JURUSAN } from "@/lib/jurusan";

const GRADE_MAP: Record<string, "X" | "XI" | "XII"> = {
  "10": "X", X: "X",
  "11": "XI", XI: "XI",
  "12": "XII", XII: "XII",
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();

  const formData = await req.formData();
  const file = formData.get("file") as File;
  if (!file) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const workbook = XLSX.read(bytes, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  // Data pembanding (diambil sekali)
  const [guruList, kelasList] = await Promise.all([
    Guru.find().select("nama").lean(),
    Kelas.find().select("grade name").lean(),
  ]);

  const guruMap = new Map<string, string>(guruList.map((g: any) => [g.nama.trim().toLowerCase(), g.nama]));
  const kodeJurusan = new Set<string>(JURUSAN.map((j) => j.kode));

  // Nomor urut terakhir per (kelas + jurusan)
  const nomorTerakhir = new Map<string, number>();
  for (const k of kelasList as any[]) {
    const [kode, no] = String(k.name).split(" ");
    const n = parseInt(no, 10);
    if (!kodeJurusan.has(kode) || isNaN(n)) continue;
    const key = `${k.grade}|${kode}`;
    nomorTerakhir.set(key, Math.max(nomorTerakhir.get(key) ?? 0, n));
  }

  const results = { berhasil: 0, gagal: 0, errors: [] as string[] };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const baris = i + 2;

    const kelasRaw = String(row["Kelas"] || "").trim().toUpperCase();
    const jurusan = String(row["Jurusan"] || "").trim().toUpperCase();
    const waliRaw = String(row["Wali Kelas"] || "").trim();
    const tahunAjaran = String(row["Tahun Ajaran"] || "").trim();

    if (!kelasRaw && !jurusan && !waliRaw && !tahunAjaran) continue; // baris kosong

    const grade = GRADE_MAP[kelasRaw];
    if (!grade) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Kelas "${kelasRaw}" tidak valid (isi 10, 11, atau 12)`);
      continue;
    }
    if (!kodeJurusan.has(jurusan)) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Jurusan "${jurusan}" tidak dikenal (${JURUSAN.map((j) => j.kode).join(", ")})`);
      continue;
    }
    const wali = guruMap.get(waliRaw.toLowerCase());
    if (!wali) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Wali kelas "${waliRaw}" tidak ditemukan di data guru`);
      continue;
    }
    if (!tahunAjaran) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Tahun ajaran wajib diisi`);
      continue;
    }

    const key = `${grade}|${jurusan}`;
    const nomor = (nomorTerakhir.get(key) ?? 0) + 1;

    try {
      await Kelas.create({
        grade,
        name: `${jurusan} ${nomor}`,
        category: jurusan,
        waliKelas: wali,
        kapasitas: 36,
        tahunAjaran,
      });
      nomorTerakhir.set(key, nomor);
      results.berhasil++;
    } catch {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Gagal menyimpan data`);
    }
  }

  return NextResponse.json(results);
}