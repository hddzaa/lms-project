import * as XLSX from "xlsx";

export function exportToExcel(rows: Record<string, any>[], sheetName: string, filename: string) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToCSV(rows: Record<string, any>[], filename: string) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTemplateSiswa() {
  const template = [
    { "Nama Lengkap": "Muhammad Aris", "NIS": "202400999", "Email": "aris@aetheris.edu", "Jenis Kelamin": "Laki-laki", "Password": "siswa123" },
    { "Nama Lengkap": "Siti Nurhaliza", "NIS": "202401000", "Email": "", "Jenis Kelamin": "Perempuan", "Password": "siswa123" },
  ];
  exportToExcel(template, "Template Siswa", "template-import-siswa");
}

export function downloadTemplateKelas() {
  const template = [
    { "Kelas": "10", "Jurusan": "PPLG", "Wali Kelas": "Nama Guru (sesuai data guru)", "Tahun Ajaran": "2026/2027", "Mata Pelajaran": "Matematika, Bahasa Indonesia" },
    { "Kelas": "11", "Jurusan": "TJKT", "Wali Kelas": "Nama Guru (sesuai data guru)", "Tahun Ajaran": "2026/2027", "Mata Pelajaran": "" },
  ];
  exportToExcel(template, "Template Kelas", "template-import-kelas");
}

export function downloadTemplateMapel() {
  const template = [
    { "Nama Mata Pelajaran": "Matematika" },
    { "Nama Mata Pelajaran": "Bahasa Indonesia" },
  ];
  exportToExcel(template, "Template Mapel", "template-import-mapel");
}

export function downloadTemplateGuru() {
  const template = [
    { "Nama Lengkap": "Dr. Budi Santoso, M.Pd", "NIP": "198001012005011001", "Email": "budi@aetheris.edu", "Mata Pelajaran": "Matematika", "Password": "guru123" },
    { "Nama Lengkap": "Siti Aminah, S.Pd", "NIP": "198505052010012002", "Email": "siti@aetheris.edu", "Mata Pelajaran": "Bahasa Indonesia", "Password": "guru123" },
  ];
  exportToExcel(template, "Template Guru", "template-import-guru");
}