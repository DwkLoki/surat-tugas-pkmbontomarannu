import ExcelJS from "exceljs";
import { DAFTAR_PENANDATANGAN } from "@/data/penandatangan";
import { formatTanggalIndo } from "./utils";
import { RekapSpdRow, getMonthLabel } from "./rekap-utils";
import { SPD_INSTANSI_NAME, SPD_TEMPAT_DIKELUARKAN } from "./spd-utils";
import {
  F4_PAGE_SETUP,
  THIN_BORDER,
  downloadWorkbookAsXlsx,
} from "./excel-helpers";

export interface ExportRekapOptions {
  rows: RekapSpdRow[];
  year: number;
  month: string;
  sumberDana: string;
  totalSpdCount: number;
}

const HEADERS = [
  "No",
  "Nomor Surat Tugas",
  "Nomor Surat Perjalanan Dinas (SPD)",
  "Nama Pegawai",
  "NIP",
  "Golongan / Pangkat",
  "Maksud Perjalanan",
  "Tempat Tujuan",
  "Lama Tugas",
  "Tanggal Berangkat",
  "Tanggal Kembali",
];

/**
 * Generate dan download file Excel (.xlsx) Rekap Bulanan SPD (per desa)
 * dengan orientasi Landscape kertas F4.
 */
export async function exportRekapSpdToExcel(
  options: ExportRekapOptions
): Promise<void> {
  const { rows, year, month, sumberDana, totalSpdCount } = options;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = SPD_INSTANSI_NAME;
  workbook.lastModifiedBy = "Sistem Surat Tugas & SPD Puskesmas";
  workbook.created = new Date();
  workbook.modified = new Date();

  const monthLabel = getMonthLabel(month);
  const sheetTitle =
    month === "ALL" ? `REKAP SPD ${year}` : `REKAP ${monthLabel.toUpperCase()} ${year}`;

  const ws = workbook.addWorksheet(sheetTitle.slice(0, 31), {
    pageSetup: {
      ...F4_PAGE_SETUP,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  ws.columns = [
    { key: "no", width: 5 },
    { key: "nomorSuratTugas", width: 23 },
    { key: "nomorSpd", width: 25 },
    { key: "namaPegawai", width: 26 },
    { key: "nip", width: 22 },
    { key: "golonganPangkat", width: 20 },
    { key: "maksudPerjalanan", width: 34 },
    { key: "tempatTujuan", width: 22 },
    { key: "lamaTugas", width: 14 },
    { key: "tanggalBerangkat", width: 18 },
    { key: "tanggalKembali", width: 18 },
  ];

  // Judul Rekap
  ws.mergeCells("A1:K1");
  const r1 = ws.getCell("A1");
  r1.value = "REKAPITULASI SURAT PERJALANAN DINAS (SPD)";
  r1.font = { name: "Arial", size: 13, bold: true };
  r1.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(1).height = 22;

  ws.mergeCells("A2:K2");
  const r2 = ws.getCell("A2");
  r2.value = "UPT PUSKESMAS BONTOMARANNU - DINAS KESEHATAN KABUPATEN TAKALAR";
  r2.font = { name: "Arial", size: 11, bold: true };
  r2.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(2).height = 18;

  const periodeStr =
    month === "ALL"
      ? `Tahun ${year}`
      : `Bulan ${monthLabel} ${year}`;
  const danaStr =
    sumberDana === "ALL" ? "Semua Sumber Dana" : `Sumber Dana: ${sumberDana}`;

  ws.mergeCells("A3:K3");
  const r3 = ws.getCell("A3");
  r3.value = `Periode: ${periodeStr}  |  ${danaStr}  |  Total ${totalSpdCount} SPD (${rows.length} Kunjungan Desa)`;
  r3.font = { name: "Arial", size: 10, italic: true };
  r3.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(3).height = 18;

  // Header Tabel (Baris 5)
  const headerRowIndex = 5;
  const headerRow = ws.getRow(headerRowIndex);
  headerRow.height = 28;
  HEADERS.forEach((title, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = title;
    cell.font = { name: "Arial", size: 9.5, bold: true };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2EFDA" },
    };
    cell.border = THIN_BORDER;
  });

  // Baris Data
  let currentRow = headerRowIndex + 1;
  for (const item of rows) {
    const r = ws.getRow(currentRow);
    const values = [
      item.no,
      item.nomorSuratTugas,
      item.nomorSpd,
      item.namaPegawai,
      item.nip,
      item.golonganPangkat,
      item.maksudPerjalanan,
      item.tempatTujuan,
      item.lamaTugas,
      formatTanggalIndo(item.tanggalBerangkat),
      formatTanggalIndo(item.tanggalKembali),
    ];

    values.forEach((val, idx) => {
      const cell = r.getCell(idx + 1);
      cell.value = val;
      cell.font = { name: "Arial", size: 9.5 };
      const isCentered = idx === 0 || idx >= 8;
      cell.alignment = {
        horizontal: isCentered ? "center" : "left",
        vertical: "middle",
        wrapText: true,
      };
      cell.border = THIN_BORDER;
    });

    const maxLines = Math.max(
      Math.ceil((item.maksudPerjalanan || "").length / 32),
      Math.ceil((item.namaPegawai || "").length / 24),
      Math.ceil((item.tempatTujuan || "").length / 20),
      1
    );
    r.height = Math.max(20, maxLines * 14 + 4);
    currentRow++;
  }

  // Baris Penandatangan di kanan bawah
  currentRow += 2;
  const kepala = DAFTAR_PENANDATANGAN[0];
  const todayFormatted = formatTanggalIndo(
    new Date().toISOString().slice(0, 10)
  );

  ws.mergeCells(`I${currentRow}:K${currentRow}`);
  ws.getCell(`I${currentRow}`).value = `${SPD_TEMPAT_DIKELUARKAN}, ${todayFormatted}`;
  ws.getCell(`I${currentRow}`).font = { name: "Arial", size: 10 };
  currentRow++;

  ws.mergeCells(`I${currentRow}:K${currentRow}`);
  ws.getCell(`I${currentRow}`).value = kepala.jabatan;
  ws.getCell(`I${currentRow}`).font = { name: "Arial", size: 10 };
  currentRow += 4;

  ws.mergeCells(`I${currentRow}:K${currentRow}`);
  ws.getCell(`I${currentRow}`).value = kepala.nama;
  ws.getCell(`I${currentRow}`).font = {
    name: "Arial",
    size: 10,
    bold: true,
    underline: true,
  };
  currentRow++;

  ws.mergeCells(`I${currentRow}:K${currentRow}`);
  ws.getCell(`I${currentRow}`).value = `NIP: ${kepala.nip}`;
  ws.getCell(`I${currentRow}`).font = { name: "Arial", size: 10 };

  const slugMonth = month === "ALL" ? "Semua-Bulan" : monthLabel;
  await downloadWorkbookAsXlsx(
    workbook,
    `Rekap_SPD_${slugMonth}_${year}.xlsx`
  );
}
