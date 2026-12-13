import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import MataPelajaran from "@/models/MataPelajaran";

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

  const existing = await MataPelajaran.find().select("nama").lean();
  const sudahAda = new Set<string>(existing.map((m: any) => String(m.nama).trim().toLowerCase()));

  const results = { berhasil: 0, gagal: 0, errors: [] as string[] };

  for (let i = 0; i < rows.length; i++) {
    const baris = i + 2;
    const nama = String(rows[i]["Nama Mata Pelajaran"] || "").trim();

    if (!nama) {
      // baris kosong: dilewati tanpa dihitung gagal, kecuali ada isi di kolom lain
      const adaIsi = Object.values(rows[i]).some((v) => String(v).trim() !== "");
      if (adaIsi) {
        results.gagal++;
        results.errors.push(`Baris ${baris}: Nama mata pelajaran wajib diisi`);
      }
      continue;
    }

    const key = nama.toLowerCase();
    if (sudahAda.has(key)) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: "${nama}" sudah ada`);
      continue;
    }

    try {
      await MataPelajaran.create({ nama });
      sudahAda.add(key);
      results.berhasil++;
    } catch {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Gagal menyimpan "${nama}"`);
    }
  }

  return NextResponse.json(results);
}