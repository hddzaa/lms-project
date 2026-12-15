import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import Kelas from "@/models/Kelas";
import Guru from "@/models/Guru";
import MataPelajaran from "@/models/MataPelajaran";

function bentukKelas(k: any, guru: any[]) {
  return {
    id: String(k._id),
    nama: (k.grade ?? "") + " " + (k.name ?? ""),
    waliKelas: k.waliKelas ?? "-",
    mapel: (k.mapel ?? []).map((m: string) => ({
      nama: m,
      guru: guru.filter((g) => g.mapel === m).map((g) => g.nama),
    })),
  };
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role ?? "";
  if (!session || !["kurikulum", "kepsek", "admin"].includes(role))
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  await connectDB();

  const kelas: any[] = await Kelas.find().sort({ grade: 1, name: 1 }).lean();
  const guru: any[] = await Guru.find().select("nama mapel").lean();

  return NextResponse.json(kelas.map((k) => bentukKelas(k, guru)));
}

// Hanya Kurikulum yang boleh mengatur mata pelajaran sebuah kelas
export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  if (session.user.role !== "kurikulum")
    return NextResponse.json({ error: "Hanya Kurikulum yang boleh mengatur mata pelajaran" }, { status: 403 });

  await connectDB();

  const body = await req.json();
  const id = String(body.id ?? "");
  const mapelBaru: string[] = Array.isArray(body.mapel)
    ? [...new Set(body.mapel.map((m: any) => String(m).trim()).filter(Boolean))] as string[]
    : [];

  if (!id) return NextResponse.json({ error: "ID kelas wajib diisi" }, { status: 400 });

  // Hanya terima nama mapel yang benar-benar ada
  const semuaMapel: any[] = await MataPelajaran.find().select("nama").lean();
  const valid = new Set(semuaMapel.map((m) => m.nama));
  const tidakValid = mapelBaru.filter((m) => !valid.has(m));
  if (tidakValid.length > 0) {
    return NextResponse.json(
      { error: `Mata pelajaran tidak dikenal: ${tidakValid.join(", ")}` },
      { status: 400 }
    );
  }

  const kelas: any = await Kelas.findByIdAndUpdate(id, { mapel: mapelBaru }, { new: true }).lean();
  if (!kelas) return NextResponse.json({ error: "Kelas tidak ditemukan" }, { status: 404 });

  const guru: any[] = await Guru.find().select("nama mapel").lean();
  return NextResponse.json(bentukKelas(kelas, guru));
}