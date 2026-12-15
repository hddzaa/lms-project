import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import Kelas from "@/models/Kelas";
import Siswa from "@/models/Siswa";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "siswa") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();

  // Ambil kelas dari data siswa terbaru (bukan dari token login yang bisa kedaluwarsa)
  const siswa: any = await Siswa.findById(session.user.id).select("kelasId").lean();
  const kelasId = siswa?.kelasId ?? session.user.kelasId;

  const kelas: any = kelasId ? await Kelas.findById(kelasId).lean() : null;
  if (!kelas) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    id: kelas._id.toString(),
    grade: kelas.grade,
    name: kelas.name,
    waliKelas: kelas.waliKelas,
  });
}