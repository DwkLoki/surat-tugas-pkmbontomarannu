import ExcelJS from "exceljs";
import type { PaperSize } from "exceljs";

/**
 * Konfigurasi standar kertas F4 portrait (OOXML PaperSize 14 = Folio 8.5" x 13")
 */
export const F4_PAGE_SETUP: Partial<ExcelJS.PageSetup> = {
  paperSize: 14 as unknown as PaperSize,
  orientation: "portrait",
  margins: {
    left: 0.5,
    right: 0.5,
    top: 0.5,
    bottom: 0.5,
    header: 0.25,
    footer: 0.25,
  },
};

export const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin" },
  left: { style: "thin" },
  bottom: { style: "thin" },
  right: { style: "thin" },
};

/**
 * Mengambil logo Kabupaten Takalar sebagai base64 agar bisa disisipkan ke ExcelJS
 */
export async function loadLogoBase64(): Promise<string | null> {
  try {
    const logoResponse = await fetch("/logo-takalar.png");
    if (!logoResponse.ok) return null;
    const logoArrayBuffer = await logoResponse.arrayBuffer();
    const logoBytes = new Uint8Array(logoArrayBuffer);
    let binary = "";
    for (let i = 0; i < logoBytes.length; i++) {
      binary += String.fromCharCode(logoBytes[i]);
    }
    return btoa(binary);
  } catch (err) {
    console.warn("Gagal memuat logo untuk Excel:", err);
    return null;
  }
}

/**
 * Menambahkan kop surat resmi UPT Puskesmas Bontomarannu pada baris 2-6
 */
export function addKopSuratToWorksheet(
  workbook: ExcelJS.Workbook,
  worksheet: ExcelJS.Worksheet,
  lastColLetter: string,
  lastColNumber: number,
  logoBase64: string | null
): void {
  if (logoBase64) {
    const imageId = workbook.addImage({
      base64: logoBase64,
      extension: "png",
    });
    worksheet.addImage(imageId, {
      tl: { col: 0.15, row: 0.45 },
      ext: { width: 68, height: 80 },
      editAs: "oneCell",
    });
  }

  worksheet.mergeCells(`A2:${lastColLetter}2`);
  const r2 = worksheet.getCell("A2");
  r2.value = "PEMERINTAH KABUPATEN TAKALAR";
  r2.font = { name: "Arial", size: 13, bold: true };
  r2.alignment = { horizontal: "center", vertical: "middle" };

  worksheet.mergeCells(`A3:${lastColLetter}3`);
  const r3 = worksheet.getCell("A3");
  r3.value = "DINAS KESEHATAN";
  r3.font = { name: "Arial", size: 14, bold: true };
  r3.alignment = { horizontal: "center", vertical: "middle" };

  worksheet.mergeCells(`A4:${lastColLetter}4`);
  const r4 = worksheet.getCell("A4");
  r4.value = "UPT PUSKESMAS BONTOMARANNU";
  r4.font = { name: "Arial Narrow", size: 15, bold: true };
  r4.alignment = { horizontal: "center", vertical: "middle" };

  worksheet.mergeCells(`A5:${lastColLetter}5`);
  const r5 = worksheet.getCell("A5");
  r5.value =
    "Barua, Desa Bontomarannu, Kec. Galesong Selatan, Kab. Takalar, Email : pkmbontomarannu12@gmail.com";
  r5.font = { name: "Arial", size: 8.5, italic: true };
  r5.alignment = { horizontal: "center", vertical: "middle" };

  for (let c = 1; c <= lastColNumber; c++) {
    worksheet.getCell(6, c).border = {
      bottom: { style: "double" },
    };
  }
}

/**
 * Trigger download buffer workbook Excel di browser
 */
export async function downloadWorkbookAsXlsx(
  workbook: ExcelJS.Workbook,
  filename: string
): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
