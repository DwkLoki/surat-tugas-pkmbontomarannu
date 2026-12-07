import ExcelJS from "exceljs";
import { Pegawai, SpdData, SpdPegawaiItem, SuratTugas } from "@/types/surat";
import { formatTanggalIndo } from "./utils";
import { formatPadNomor } from "./nomor-surat";
import {
  SPD_INSTANSI_NAME,
  SPD_PERHATIAN_TEXT,
  SPD_TELAH_DIPERIKSA_TEXT,
  SPD_TEMPAT_DIKELUARKAN,
  getSpdDateRange,
  getSpdRoutePairs,
  toRomanNumeral,
} from "./spd-utils";
import {
  F4_PAGE_SETUP,
  THIN_BORDER,
  addKopSuratToWorksheet,
  downloadWorkbookAsXlsx,
  loadLogoBase64,
} from "./excel-helpers";

const FONT_NAME = "Arial";

function sanitizeSheetName(raw: string): string {
  // Excel membatasi nama sheet maksimal 31 karakter dan melarang \ / ? * [ ] :
  return raw.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31);
}

function applyBoxBorders(
  ws: ExcelJS.Worksheet,
  startRow: number,
  endRow: number,
  startCol: number,
  endCol: number
): void {
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      ws.getCell(r, c).border = {
        top: r === startRow ? { style: "thin" } : undefined,
        bottom: r === endRow ? { style: "thin" } : undefined,
        left: c === startCol ? { style: "thin" } : undefined,
        right: c === endCol ? { style: "thin" } : undefined,
      };
    }
  }
}

function appendSpdPageOne(
  workbook: ExcelJS.Workbook,
  ws: ExcelJS.Worksheet,
  surat: SuratTugas,
  spdData: SpdData,
  petugas: Pegawai,
  item: SpdPegawaiItem,
  logoBase64: string | null
): number {
  addKopSuratToWorksheet(workbook, ws, "F", 6, logoBase64);

  // Meta kanan atas (Baris 8-10)
  const metaRows: Array<[string, string]> = [
    ["Lembar ke", spdData.lembarKe || "-"],
    ["Kode No.", spdData.kodeNo || "-"],
    ["Nomor", item.nomorSpd],
  ];
  let row = 8;
  for (const [label, val] of metaRows) {
    ws.getCell(`D${row}`).value = label;
    ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 10 };
    ws.getCell(`E${row}`).value = ":";
    ws.getCell(`E${row}`).font = { name: FONT_NAME, size: 10 };
    ws.getCell(`E${row}`).alignment = { horizontal: "center" };
    ws.getCell(`F${row}`).value = val;
    ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 10 };
    row++;
  }

  // Judul SPD (Baris 12)
  row = 12;
  ws.mergeCells(`A${row}:F${row}`);
  const titleCell = ws.getCell(`A${row}`);
  titleCell.value = "SURAT PERJALANAN DINAS (SPD)";
  titleCell.font = { name: FONT_NAME, size: 11, bold: true };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(row).height = 22;
  for (let c = 1; c <= 6; c++) {
    ws.getCell(row, c).border = {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: c === 1 ? { style: "thin" } : undefined,
      right: c === 6 ? { style: "thin" } : undefined,
    };
  }
  row++;

  const { tanggalBerangkat, tanggalKembali } = getSpdDateRange(
    surat.tanggalPerjalanan
  );
  const pejabat = spdData.pejabatMemerintahkan || surat.pejabatPenandatangan;
  const nipText = petugas.nip && petugas.nip !== "-" ? petugas.nip : "-";
  const tujuanText = (surat.tempatTujuan || []).join(", ");

  const addSpdRow = (
    noLabel: string,
    label: string,
    value: string,
    options?: { minHeight?: number; colon?: boolean }
  ) => {
    const r = row;
    ws.getCell(`A${r}`).value = noLabel;
    ws.getCell(`A${r}`).font = { name: FONT_NAME, size: 10 };
    ws.getCell(`A${r}`).alignment = { horizontal: "center", vertical: "top" };

    ws.getCell(`B${r}`).value = label;
    ws.getCell(`B${r}`).font = { name: FONT_NAME, size: 10 };
    ws.getCell(`B${r}`).alignment = { wrapText: true, vertical: "top" };

    ws.getCell(`C${r}`).value = options?.colon === false ? "" : ":";
    ws.getCell(`C${r}`).font = { name: FONT_NAME, size: 10 };
    ws.getCell(`C${r}`).alignment = { horizontal: "center", vertical: "top" };

    ws.mergeCells(`D${r}:F${r}`);
    const valCell = ws.getCell(`D${r}`);
    valCell.value = value;
    valCell.font = { name: FONT_NAME, size: 10 };
    valCell.alignment = { wrapText: true, vertical: "top" };

    for (let c = 1; c <= 6; c++) {
      ws.getCell(r, c).border = THIN_BORDER;
    }

    if (options?.minHeight) {
      ws.getRow(r).height = options.minHeight;
    } else {
      const approxLines = Math.max(
        Math.ceil(label.length / 32),
        Math.ceil(value.length / 46),
        value.split("\n").length
      );
      ws.getRow(r).height = Math.max(20, approxLines * 15);
    }

    row++;
    return r;
  };

  // Baris 1-10 sesuai template resmi
  addSpdRow("1", "Pejabat Berwenang yang memerintahkan", pejabat.jabatan);
  addSpdRow(
    "2",
    "Nama / NIP Pegawai yang melaksanakan Perjalanan Dinas",
    `${petugas.nama}\n${nipText}`,
    { minHeight: 34 }
  );

  const r3a = addSpdRow("3", "a. Pangkat dan Golongan", petugas.pangkatGol || "-");
  addSpdRow("", "b. Jabatan/Instansi", petugas.jabatan || "-");
  const r3c = addSpdRow(
    "",
    "c. Tingkat Biaya Perjalanan Dinas",
    spdData.tingkatBiaya || "-"
  );
  ws.mergeCells(`A${r3a}:A${r3c}`);

  addSpdRow("4", "Maksud Perjalanan Dinas", surat.maksudPerjalanan);
  addSpdRow(
    "5",
    "Alat Angkutan yang dipergunakan",
    spdData.alatAngkutan || "-"
  );

  const r6a = addSpdRow("6", "a. Tempat Berangkat", SPD_INSTANSI_NAME);
  const r6b = addSpdRow("", "b. Tempat Tujuan", tujuanText);
  ws.mergeCells(`A${r6a}:A${r6b}`);

  const r7a = addSpdRow("7", "a. Lamanya Perjalanan Dinas", surat.lamanya);
  addSpdRow("", "b. Tanggal Berangkat", formatTanggalIndo(tanggalBerangkat));
  const r7c = addSpdRow(
    "",
    "c. Tanggal harus kembali/tiba",
    formatTanggalIndo(tanggalKembali)
  );
  ws.mergeCells(`A${r7a}:A${r7c}`);

  addSpdRow("8", "Pengikut :", spdData.pengikut || "-");

  const r9 = addSpdRow("9", "Pembebanan Anggaran", "", { colon: false });
  addSpdRow("", "a. Instansi", SPD_INSTANSI_NAME);
  const r9b = addSpdRow("", "b. Akun", spdData.akunAnggaran || "-");
  ws.mergeCells(`A${r9}:A${r9b}`);

  addSpdRow("10", "Keterangan lain-lain", spdData.keteranganLain || "-", {
    minHeight: 46,
  });

  // Blok Dikeluarkan di / Tanda Tangan Halaman 1
  row++;
  ws.getCell(`D${row}`).value = "Dikeluarkan di";
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 10 };
  ws.getCell(`E${row}`).value = ":";
  ws.getCell(`E${row}`).alignment = { horizontal: "center" };
  ws.getCell(`F${row}`).value = SPD_TEMPAT_DIKELUARKAN;
  ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 10 };
  row++;

  ws.getCell(`D${row}`).value = "Pada tanggal";
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 10 };
  ws.getCell(`E${row}`).value = ":";
  ws.getCell(`E${row}`).alignment = { horizontal: "center" };
  ws.getCell(`F${row}`).value = formatTanggalIndo(surat.tanggalSurat);
  ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 10 };
  row += 2;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = pejabat.jabatan;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 10 };
  row += 4;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = pejabat.nama;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 10, bold: true, underline: true };
  row++;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = `NIP: ${pejabat.nip}`;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 10 };

  return row;
}

function appendSpdPageTwo(
  ws: ExcelJS.Worksheet,
  startRow: number,
  surat: SuratTugas,
  spdData: SpdData
): void {
  let row = startRow;
  const routes = getSpdRoutePairs(surat.tempatTujuan, surat.tanggalPerjalanan);
  const { tanggalBerangkat, tanggalKembali } = getSpdDateRange(
    surat.tanggalPerjalanan
  );
  const pejabat = spdData.pejabatMemerintahkan || surat.pejabatPenandatangan;
  const firstDestination = routes[0]?.tujuan || "-";
  const firstDate = routes[0]?.tanggal || tanggalBerangkat;

  // POIN I (Kiri kosong, Kanan terisi Berangkat dari UPT Puskesmas)
  const p1Start = row;
  ws.getCell(`D${row}`).value = "I. Berangkat dari";
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`E${row}`).value = ":";
  ws.getCell(`E${row}`).alignment = { horizontal: "center" };
  ws.getCell(`F${row}`).value = SPD_INSTANSI_NAME;
  ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = "(Tempat Kedudukan)";
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.getCell(`D${row}`).value = "Ke";
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`E${row}`).value = ":";
  ws.getCell(`E${row}`).alignment = { horizontal: "center" };
  ws.getCell(`F${row}`).value = firstDestination;
  ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.getCell(`D${row}`).value = "Pada Tanggal";
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`E${row}`).value = ":";
  ws.getCell(`E${row}`).alignment = { horizontal: "center" };
  ws.getCell(`F${row}`).value = formatTanggalIndo(firstDate);
  ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = pejabat.jabatan;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
  row += 3;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = pejabat.nama;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5, bold: true, underline: true };
  row++;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = `NIP : ${pejabat.nip}`;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };

  const p1End = row;
  applyBoxBorders(ws, p1Start, p1End, 1, 3);
  applyBoxBorders(ws, p1Start, p1End, 4, 6);
  row++;

  // POIN II .. N+1 (Destinasi Perjalanan)
  routes.forEach((route, idx) => {
    const roman = toRomanNumeral(idx + 2);
    const blockStart = row;
    const tglIndo = formatTanggalIndo(route.tanggal);

    // Baris 1: Tiba di | Berangkat dari
    ws.getCell(`A${row}`).value = `${roman}.`;
    ws.getCell(`A${row}`).font = { name: FONT_NAME, size: 9.5 };
    ws.getCell(`A${row}`).alignment = { horizontal: "center" };
    ws.mergeCells(`B${row}:C${row}`);
    ws.getCell(`B${row}`).value = `Tiba di : ${route.tujuan}`;
    ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };

    ws.getCell(`D${row}`).value = "Berangkat dari";
    ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
    ws.getCell(`E${row}`).value = ":";
    ws.getCell(`E${row}`).alignment = { horizontal: "center" };
    ws.getCell(`F${row}`).value = route.tujuan;
    ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 9.5 };
    row++;

    // Baris 2: Pada tanggal | Ke : UPT Puskesmas
    ws.mergeCells(`B${row}:C${row}`);
    ws.getCell(`B${row}`).value = `Pada tanggal : ${tglIndo}`;
    ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };

    ws.getCell(`D${row}`).value = "Ke";
    ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
    ws.getCell(`E${row}`).value = ":";
    ws.getCell(`E${row}`).alignment = { horizontal: "center" };
    ws.getCell(`F${row}`).value = SPD_INSTANSI_NAME;
    ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 9.5 };
    row++;

    // Baris 3: kosong kiri | Pada Tanggal kanan
    ws.getCell(`D${row}`).value = "Pada Tanggal";
    ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
    ws.getCell(`E${row}`).value = ":";
    ws.getCell(`E${row}`).alignment = { horizontal: "center" };
    ws.getCell(`F${row}`).value = tglIndo;
    ws.getCell(`F${row}`).font = { name: FONT_NAME, size: 9.5 };
    row += 2; // space TTD

    // Baris titik-titik TTD pejabat tempat tujuan
    ws.mergeCells(`B${row}:C${row}`);
    ws.getCell(`B${row}`).value = "...................................................";
    ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };

    ws.mergeCells(`D${row}:F${row}`);
    ws.getCell(`D${row}`).value = "...................................................";
    ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
    row++;

    // Baris NIP
    ws.mergeCells(`B${row}:C${row}`);
    ws.getCell(`B${row}`).value = "NIP";
    ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };

    ws.mergeCells(`D${row}:F${row}`);
    ws.getCell(`D${row}`).value = "NIP";
    ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };

    const blockEnd = row;
    applyBoxBorders(ws, blockStart, blockEnd, 1, 3);
    applyBoxBorders(ws, blockStart, blockEnd, 4, 6);
    row++;
  });

  // POIN N+2 (Tiba kembali di UPT Puskesmas + Telah diperiksa)
  const returnRoman = toRomanNumeral(routes.length + 2);
  const retStart = row;

  ws.getCell(`A${row}`).value = `${returnRoman}.`;
  ws.getCell(`A${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`A${row}`).alignment = { horizontal: "center" };
  ws.mergeCells(`B${row}:C${row}`);
  ws.getCell(`B${row}`).value = `Tiba di : ${SPD_INSTANSI_NAME}`;
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.mergeCells(`B${row}:C${row}`);
  ws.getCell(`B${row}`).value = "(Tempat Kedudukan)";
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.mergeCells(`B${row}:C${row}`);
  ws.getCell(`B${row}`).value = `Pada Tanggal : ${formatTanggalIndo(tanggalKembali)}`;
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };
  row++;

  ws.mergeCells(`B${row}:C${row}`);
  ws.getCell(`B${row}`).value = pejabat.jabatan;
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };
  row += 3;

  ws.mergeCells(`B${row}:C${row}`);
  ws.getCell(`B${row}`).value = pejabat.nama;
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5, bold: true, underline: true };
  row++;

  ws.mergeCells(`B${row}:C${row}`);
  ws.getCell(`B${row}`).value = `NIP : ${pejabat.nip}`;
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };

  const retEnd = row;
  ws.mergeCells(`D${retStart}:F${retEnd}`);
  const checkedCell = ws.getCell(`D${retStart}`);
  checkedCell.value = SPD_TELAH_DIPERIKSA_TEXT;
  checkedCell.font = { name: FONT_NAME, size: 9.5 };
  checkedCell.alignment = { wrapText: true, vertical: "top" };

  applyBoxBorders(ws, retStart, retEnd, 1, 3);
  applyBoxBorders(ws, retStart, retEnd, 4, 6);
  row++;

  // POIN N+3 (Catatan Lain-lain - 2 baris kosong)
  const noteRoman = toRomanNumeral(routes.length + 3);
  ws.getCell(`A${row}`).value = `${noteRoman}.`;
  ws.getCell(`A${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`A${row}`).alignment = { horizontal: "center", vertical: "top" };
  ws.mergeCells(`B${row}:F${row}`);
  ws.getCell(`B${row}`).value = "Catatan Lain-lain :";
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`B${row}`).alignment = { vertical: "top" };
  ws.getRow(row).height = 36;
  applyBoxBorders(ws, row, row, 1, 6);
  row++;

  // POIN N+4 (PERHATIAN)
  const attRoman = toRomanNumeral(routes.length + 4);
  const attStart = row;
  ws.getCell(`A${row}`).value = `${attRoman}.`;
  ws.getCell(`A${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`A${row}`).alignment = { horizontal: "center", vertical: "top" };
  ws.mergeCells(`B${row}:F${row}`);
  ws.getCell(`B${row}`).value = "PERHATIAN :";
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5, bold: true };
  row++;

  ws.mergeCells(`B${row}:F${row}`);
  ws.getCell(`B${row}`).value = SPD_PERHATIAN_TEXT;
  ws.getCell(`B${row}`).font = { name: FONT_NAME, size: 9.5 };
  ws.getCell(`B${row}`).alignment = { wrapText: true, vertical: "top" };
  ws.getRow(row).height = 42;
  applyBoxBorders(ws, attStart, row, 1, 6);
  row += 2;

  // TTD Penutup Halaman 2
  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = pejabat.jabatan;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
  row += 3;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = pejabat.nama;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5, bold: true, underline: true };
  row++;

  ws.mergeCells(`D${row}:F${row}`);
  ws.getCell(`D${row}`).value = `NIP : ${pejabat.nip}`;
  ws.getCell(`D${row}`).font = { name: FONT_NAME, size: 9.5 };
}

/**
 * Generate dan download file Excel (.xlsx) SPD untuk seluruh pegawai dalam Surat Tugas.
 * Setiap pegawai mendapat 1 worksheet berisi Halaman 1 dan Halaman 2 (dipisah page break).
 */
export async function exportSpdToExcel(
  surat: SuratTugas,
  spdData: SpdData
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = SPD_INSTANSI_NAME;
  workbook.lastModifiedBy = "Sistem Surat Tugas Puskesmas";
  workbook.created = new Date();
  workbook.modified = new Date();

  const logoBase64 = await loadLogoBase64();
  const petugasList = surat.petugasDitugaskan || [];
  const usedSheetNames = new Set<string>();

  petugasList.forEach((petugas, idx) => {
    const item: SpdPegawaiItem = spdData.items[idx] || {
      pegawaiId: petugas.id,
      pegawaiNama: petugas.nama,
      nomorUrutSpd: idx + 1,
      nomorSpd: `0${idx + 1} / UPT PKM-BM`,
    };

    const firstName = petugas.nama.split(",")[0].trim();
    const baseName = sanitizeSheetName(
      `SPD ${formatPadNomor(item.nomorUrutSpd)} - ${firstName}`
    );
    let sheetName = baseName;
    let suffix = 2;
    while (usedSheetNames.has(sheetName)) {
      sheetName = sanitizeSheetName(`${baseName.slice(0, 27)} (${suffix++})`);
    }
    usedSheetNames.add(sheetName);

    const ws = workbook.addWorksheet(sheetName, {
      pageSetup: {
        ...F4_PAGE_SETUP,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 2,
      },
    });

    ws.columns = [
      { key: "colA", width: 5 },
      { key: "colB", width: 34 },
      { key: "colC", width: 4 },
      { key: "colD", width: 17 },
      { key: "colE", width: 3 },
      { key: "colF", width: 30 },
    ];

    const lastPage1Row = appendSpdPageOne(
      workbook,
      ws,
      surat,
      spdData,
      petugas,
      item,
      logoBase64
    );

    ws.getRow(lastPage1Row).addPageBreak();
    appendSpdPageTwo(ws, lastPage1Row + 1, surat, spdData);
  });

  const cleanNomor = (surat.nomorSurat || "SPD")
    .replace(/\//g, "-")
    .replace(/\s+/g, "");
  await downloadWorkbookAsXlsx(workbook, `SPD_${cleanNomor}.xlsx`);
}
