import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import Guru from "@/models/Guru";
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

  const mapelList = await MataPelajaran.find().select("nama").lean();
  const mapelMap = new Map<string, string>(
    mapelList.map((m: any) => [String(m.nama).trim().toLowerCase(), m.nama])
  );

  const results = { berhasil: 0, gagal: 0, errors: [] as string[] };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const baris = i + 2;

    const nama = String(row["Nama Lengkap"] || "").trim();
    const nip = String(row["NIP"] || "").trim();
    const email = String(row["Email"] || "").trim();
    const mapelRaw = String(row["Mata Pelajaran"] || "").trim();
    const password = String(row["Password"] || "").trim();

    // Baris benar-benar kosong: lewati
    if (!nama && !nip && !email && !mapelRaw && !password) continue;

    if (!nama || !nip || !email || !mapelRaw || !password) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Nama, NIP, Email, Mata Pelajaran, dan Password wajib diisi`);
      continue;
    }
    if (password.length < 6) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Password minimal 6 karakter`);
      continue;
    }
    const mapel = mapelMap.get(mapelRaw.toLowerCase());
    if (!mapel) {
      results.gagal++;
      results.errors.push(`Baris ${baris}: Mata pelajaran "${mapelRaw}" belum ada di data mapel`);
      continue;
    }

    try {
      // create() menjalankan hook pre-save, jadi password otomatis di-hash
      await Guru.create({ nama, nip, email, mapel, password });
      results.berhasil++;
    } catch (err: any) {
      results.gagal++;
      if (err.code === 11000) {
        results.errors.push(`Baris ${baris}: NIP "${nip}" sudah terdaftar`);
      } else {
        results.errors.push(`Baris ${baris}: Gagal menyimpan data`);
      }
    }
  }

  return NextResponse.json(results);
}