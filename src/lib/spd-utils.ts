import { SpdData, SpdPegawaiItem, SuratTugas } from "@/types/surat";
import { getRomanMonth } from "./utils";
import { formatPadNomor, getYearFromDate } from "./nomor-surat";

export const SPD_INSTANSI_NAME = "UPT Puskesmas Bontomarannu";
export const SPD_TEMPAT_DIKELUARKAN = "Bontomarannu";

export const SPD_TELAH_DIPERIKSA_TEXT =
  "Telah diperiksa dengan keterangan bahwa perjalanan tersebut, atas perintahnya dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya.";

export const SPD_PERHATIAN_TEXT =
  "PPK yang menerbitkan SPD, pegawai yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran bertanggung jawab berdasarkan peraturan-peraturan Keuangan Negara apabila negara menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.";

const ROMAN_PAIRS: Array<[number, string]> = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/**
 * Konversi bilangan bulat positif ke angka Romawi (I, II, III, IV, dst.)
 */
export function toRomanNumeral(num: number): string {
  if (!Number.isInteger(num) || num <= 0) return "I";
  let remaining = num;
  let result = "";
  for (const [value, symbol] of ROMAN_PAIRS) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }
  return result;
}

/**
 * Generate format nomor SPD:
 * Contoh: "01 / UPT PKM-BM / XII / 2026"
 */
export function generateNomorSpd(
  nomorUrutSpd: number,
  tanggalSuratStr: string
): string {
  const parts = (tanggalSuratStr || "").split("-");
  const month =
    parts.length === 3 ? parseInt(parts[1], 10) : new Date().getMonth() + 1;
  const year =
    parts.length === 3 ? parts[0] : new Date().getFullYear().toString();

  const padUrut = formatPadNomor(nomorUrutSpd);
  const romanMonth = getRomanMonth(month);

  return `${padUrut} / UPT PKM-BM / ${romanMonth} / ${year}`;
}

/**
 * Mengambil nomor urut SPD berikutnya pada tahun yang sama (reset ke 1 tiap ganti tahun)
 */
export function getNextNomorUrutSpd(
  allSurat: SuratTugas[],
  year: number,
  excludeSuratId?: string,
  extraUsedNumbers: number[] = []
): number {
  let maxNomor = 0;

  for (const s of allSurat) {
    if (excludeSuratId && s.id === excludeSuratId) continue;
    if (getYearFromDate(s.tanggalSurat) !== year) continue;

    for (const item of s.spdData?.items || []) {
      if (item.nomorUrutSpd > maxNomor) {
        maxNomor = item.nomorUrutSpd;
      }
    }
  }

  for (const num of extraUsedNumbers) {
    if (num > maxNomor) {
      maxNomor = num;
    }
  }

  return maxNomor + 1;
}

/**
 * Membangun atau menyinkronkan data SPD untuk suatu Surat Tugas terhadap daftar pegawai terbarunya.
 */
export function buildOrSyncSpdData(
  surat: SuratTugas,
  allSurat: SuratTugas[]
): { spdData: SpdData; needsSave: boolean } {
  const year = getYearFromDate(surat.tanggalSurat) ?? new Date().getFullYear();
  const petugasList = surat.petugasDitugaskan || [];
  const existing = surat.spdData;

  if (!existing) {
    let nextNum = getNextNomorUrutSpd(allSurat, year, surat.id);
    const items: SpdPegawaiItem[] = petugasList.map((p) => {
      const num = nextNum++;
      return {
        pegawaiId: p.id,
        pegawaiNama: p.nama,
        nomorUrutSpd: num,
        nomorSpd: generateNomorSpd(num, surat.tanggalSurat),
      };
    });

    return {
      spdData: {
        lembarKe: "-",
        kodeNo: "-",
        pejabatMemerintahkan: surat.pejabatPenandatangan,
        tingkatBiaya: "-",
        alatAngkutan: "-",
        pengikut: "-",
        akunAnggaran: "-",
        keteranganLain: "-",
        items,
      },
      needsSave: true,
    };
  }

  // Rekonsiliasi pegawai lama vs pegawai terbaru
  const existingItems = existing.items || [];
  const consumedIndices = new Set<number>();
  const matchedExisting: Array<SpdPegawaiItem | null> = petugasList.map((p) => {
    const idx = existingItems.findIndex(
      (item, i) => !consumedIndices.has(i) && item.pegawaiId === p.id
    );
    if (idx !== -1) {
      consumedIndices.add(idx);
      return existingItems[idx];
    }
    return null;
  });

  const retainedNumbers = matchedExisting
    .filter((m): m is SpdPegawaiItem => m !== null)
    .map((m) => m.nomorUrutSpd);

  let nextNum = getNextNomorUrutSpd(
    allSurat,
    year,
    surat.id,
    retainedNumbers
  );

  let itemsChanged = existingItems.length !== petugasList.length;
  const syncedItems: SpdPegawaiItem[] = petugasList.map((p, idx) => {
    const found = matchedExisting[idx];
    if (found) {
      if (found.pegawaiNama !== p.nama) {
        itemsChanged = true;
        return { ...found, pegawaiNama: p.nama };
      }
      return found;
    }
    itemsChanged = true;
    const num = nextNum++;
    return {
      pegawaiId: p.id,
      pegawaiNama: p.nama,
      nomorUrutSpd: num,
      nomorSpd: generateNomorSpd(num, surat.tanggalSurat),
    };
  });

  return {
    spdData: {
      ...existing,
      items: syncedItems,
    },
    needsSave: itemsChanged,
  };
}

/**
 * Mengambil tanggal berangkat (paling awal) dan tanggal kembali (paling akhir)
 */
export function getSpdDateRange(tanggalPerjalanan: string[]): {
  tanggalBerangkat: string;
  tanggalKembali: string;
} {
  const sorted = (tanggalPerjalanan || []).filter(Boolean).sort();
  return {
    tanggalBerangkat: sorted[0] || "",
    tanggalKembali: sorted[sorted.length - 1] || sorted[0] || "",
  };
}

/**
 * Mengambil pasangan rute tujuan dan tanggal kunjungan secara berurutan
 */
export function getSpdRoutePairs(
  tempatTujuan: string[],
  tanggalPerjalanan: string[]
): Array<{ tujuan: string; tanggal: string }> {
  const destinations = tempatTujuan || [];
  const dates = tanggalPerjalanan || [];
  const fallbackDate = dates[0] || "";

  return destinations.map((tujuan, idx) => ({
    tujuan,
    tanggal: dates[idx] || fallbackDate,
  }));
}

/**
 * Memvalidasi agar nomor urut SPD tidak dobel dalam 1 surat maupun lintas surat di tahun yang sama
 */
export function validateSpdNomorItems(
  allSurat: SuratTugas[],
  tahun: number,
  items: SpdPegawaiItem[],
  currentSuratId: string
): { valid: boolean; message?: string } {
  const seenInCurrent = new Set<number>();

  for (const item of items) {
    if (!Number.isInteger(item.nomorUrutSpd) || item.nomorUrutSpd < 1) {
      return {
        valid: false,
        message: `Nomor urut SPD untuk ${item.pegawaiNama} harus minimal 1.`,
      };
    }
    if (seenInCurrent.has(item.nomorUrutSpd)) {
      return {
        valid: false,
        message: `Nomor urut SPD #${formatPadNomor(
          item.nomorUrutSpd
        )} dipakai lebih dari satu pegawai di surat ini.`,
      };
    }
    seenInCurrent.add(item.nomorUrutSpd);
  }

  for (const s of allSurat) {
    if (s.id === currentSuratId) continue;
    if (getYearFromDate(s.tanggalSurat) !== tahun) continue;

    for (const existingItem of s.spdData?.items || []) {
      if (seenInCurrent.has(existingItem.nomorUrutSpd)) {
        return {
          valid: false,
          message: `Nomor urut SPD #${formatPadNomor(
            existingItem.nomorUrutSpd
          )} sudah digunakan pada surat "${s.nomorSurat}" (${existingItem.pegawaiNama}).`,
        };
      }
    }
  }

  return { valid: true };
}
