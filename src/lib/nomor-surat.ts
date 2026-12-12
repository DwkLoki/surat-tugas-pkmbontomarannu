import { SuratTugas } from "@/types/surat";
import { formatTanggalIndo } from "@/lib/utils";

export const MAX_SURAT_PER_HARI = 30;

export interface DateSlotInfo {
  tanggal: string;
  tahun: number;
  blockIndex: number;
  rangeStart: number;
  rangeEnd: number;
  usedNumbers: number[];
  availableNumbers: number[];
  usedCountOnDate: number;
  nextAvailable: number | null;
  isFull: boolean;
  isSharedBlock: boolean;
}

export interface NomorValidationResult {
  valid: boolean;
  reason?: "invalid" | "duplicate" | "quota_full" | "out_of_block";
  message?: string;
  slotInfo?: DateSlotInfo;
}

export interface EmptySlotBlock {
  blockIndex: number;
  rangeStart: number;
  rangeEnd: number;
  dates: string[];
  primaryDate: string | null;
  usedNumbers: number[];
  availableNumbers: number[];
  isFull: boolean;
}

export function getYearFromDate(dateStr?: string): number | null {
  if (!dateStr || dateStr.length < 4) return null;
  const parsed = parseInt(dateStr.slice(0, 4), 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function getBlockIndex(nomorUrut: number): number {
  if (!nomorUrut || nomorUrut < 1) return 0;
  return Math.floor((nomorUrut - 1) / MAX_SURAT_PER_HARI);
}

export function formatPadNomor(nomor: number): string {
  return nomor < 10 ? `0${nomor}` : `${nomor}`;
}

function getSuratInYear(
  allSurat: SuratTugas[],
  year: number,
  excludeSuratId?: string
): SuratTugas[] {
  return allSurat.filter((s) => {
    if (excludeSuratId && s.id === excludeSuratId) return false;
    return getYearFromDate(s.tanggalSurat) === year;
  });
}

/**
 * Menghitung informasi blok dan slot nomor yang tersedia untuk suatu tanggal surat
 * dengan aturan maksimal 30 nomor per hari aktif (Opsi A).
 */
export function getDateSlotInfo(
  allSurat: SuratTugas[],
  tanggalSurat: string,
  excludeSuratId?: string
): DateSlotInfo {
  const tahun = getYearFromDate(tanggalSurat) ?? new Date().getFullYear();
  const otherSurat = getSuratInYear(allSurat, tahun, excludeSuratId);

  const usedNumbersInYear = new Set<number>();
  for (const s of otherSurat) {
    if (s.nomorUrut >= 1) {
      usedNumbersInYear.add(s.nomorUrut);
    }
  }

  const suratOnDate = otherSurat.filter((s) => s.tanggalSurat === tanggalSurat);
  let blockIndex = 0;
  let isSharedBlock = false;

  if (suratOnDate.length > 0) {
    // Tanggal ini sudah aktif: pakai blok nomor terendah yang sudah terpakai pada tanggal ini
    const blocksOnDate = suratOnDate
      .filter((s) => s.nomorUrut >= 1)
      .map((s) => getBlockIndex(s.nomorUrut));
    blockIndex = blocksOnDate.length > 0 ? Math.min(...blocksOnDate) : 0;
  } else {
    const earlier = otherSurat.filter(
      (s) => s.tanggalSurat && s.tanggalSurat < tanggalSurat && s.nomorUrut >= 1
    );
    const later = otherSurat.filter(
      (s) => s.tanggalSurat && s.tanggalSurat > tanggalSurat && s.nomorUrut >= 1
    );

    if (later.length === 0) {
      // Tanggal baru setelah semua surat yang ada: buka blok baru (+30)
      blockIndex =
        earlier.length === 0
          ? 0
          : Math.max(...earlier.map((s) => getBlockIndex(s.nomorUrut))) + 1;
    } else {
      // Backdate ke tanggal kosong di antara surat yang sudah ada
      const minBlockLater = Math.min(
        ...later.map((s) => getBlockIndex(s.nomorUrut))
      );
      const maxBlockEarlier =
        earlier.length > 0
          ? Math.max(...earlier.map((s) => getBlockIndex(s.nomorUrut)))
          : -1;

      if (maxBlockEarlier + 1 < minBlockLater) {
        blockIndex = maxBlockEarlier + 1;
      } else {
        blockIndex = maxBlockEarlier >= 0 ? maxBlockEarlier : minBlockLater;
        isSharedBlock = true;
      }
    }
  }

  const rangeStart = blockIndex * MAX_SURAT_PER_HARI + 1;
  const rangeEnd = (blockIndex + 1) * MAX_SURAT_PER_HARI;

  const usedNumbers: number[] = [];
  const availableNumbers: number[] = [];

  for (let n = rangeStart; n <= rangeEnd; n++) {
    if (usedNumbersInYear.has(n)) {
      usedNumbers.push(n);
    } else {
      availableNumbers.push(n);
    }
  }

  const usedCountOnDate = suratOnDate.length;
  const isFull =
    availableNumbers.length === 0 || usedCountOnDate >= MAX_SURAT_PER_HARI;
  const nextAvailable = isFull ? null : availableNumbers[0];

  return {
    tanggal: tanggalSurat,
    tahun,
    blockIndex,
    rangeStart,
    rangeEnd,
    usedNumbers,
    availableNumbers,
    usedCountOnDate,
    nextAvailable,
    isFull,
    isSharedBlock,
  };
}

/**
 * Validasi penomoran surat untuk mencegah nomor dobel dan melewati batas 30/hari.
 */
export function validateNomorUrutSelection(
  allSurat: SuratTugas[],
  tanggalSurat: string,
  nomorUrut: number,
  options?: {
    excludeSuratId?: string;
    originalTanggal?: string;
    originalNomorUrut?: number;
  }
): NomorValidationResult {
  if (!Number.isInteger(nomorUrut) || nomorUrut < 1) {
    return {
      valid: false,
      reason: "invalid",
      message: "Nomor urut surat harus berupa bilangan bulat minimal 1.",
    };
  }

  const tahun = getYearFromDate(tanggalSurat) ?? new Date().getFullYear();
  const otherSurat = getSuratInYear(allSurat, tahun, options?.excludeSuratId);

  const duplicate = otherSurat.find((s) => s.nomorUrut === nomorUrut);
  if (duplicate) {
    return {
      valid: false,
      reason: "duplicate",
      message: `Nomor urut ${formatPadNomor(
        nomorUrut
      )} sudah dipakai oleh surat "${duplicate.nomorSurat}" (${formatTanggalIndo(
        duplicate.tanggalSurat
      )}). Pilih nomor kosong yang tersedia.`,
    };
  }

  const slotInfo = getDateSlotInfo(
    allSurat,
    tanggalSurat,
    options?.excludeSuratId
  );

  // Izinkan mempertahankan nomor lama saat edit jika tanggal & nomor tidak diubah
  const isUnchangedLegacyEdit =
    Boolean(options?.excludeSuratId) &&
    tanggalSurat === options?.originalTanggal &&
    nomorUrut === options?.originalNomorUrut;

  if (isUnchangedLegacyEdit) {
    return { valid: true, slotInfo };
  }

  if (slotInfo.isFull) {
    return {
      valid: false,
      reason: "quota_full",
      message: `Kuota maksimal ${MAX_SURAT_PER_HARI} nomor surat untuk tanggal ${formatTanggalIndo(
        tanggalSurat
      )} (Blok ${formatPadNomor(slotInfo.rangeStart)}–${formatPadNomor(
        slotInfo.rangeEnd
      )}) sudah penuh. Silakan pilih tanggal lain yang masih memiliki slot kosong.`,
      slotInfo,
    };
  }

  if (nomorUrut < slotInfo.rangeStart || nomorUrut > slotInfo.rangeEnd) {
    return {
      valid: false,
      reason: "out_of_block",
      message: `Nomor urut ${formatPadNomor(
        nomorUrut
      )} berada di luar slot tanggal ${formatTanggalIndo(
        tanggalSurat
      )} (Blok ${formatPadNomor(slotInfo.rangeStart)}–${formatPadNomor(
        slotInfo.rangeEnd
      )}). Gunakan nomor pada blok tersebut atau ubah tanggal surat.`,
      slotInfo,
    };
  }

  return { valid: true, slotInfo };
}

/**
 * Mengelompokkan seluruh blok penomoran dalam suatu tahun beserta daftar slot kosongnya.
 */
export function getEmptySlotBlocks(
  allSurat: SuratTugas[],
  year: number
): EmptySlotBlock[] {
  const yearSurat = getSuratInYear(allSurat, year).filter(
    (s) => s.nomorUrut >= 1
  );
  if (yearSurat.length === 0) return [];

  const maxBlock = Math.max(
    ...yearSurat.map((s) => getBlockIndex(s.nomorUrut))
  );

  const blocks: EmptySlotBlock[] = [];

  for (let b = 0; b <= maxBlock; b++) {
    const rangeStart = b * MAX_SURAT_PER_HARI + 1;
    const rangeEnd = (b + 1) * MAX_SURAT_PER_HARI;

    const suratInBlock = yearSurat.filter(
      (s) => s.nomorUrut >= rangeStart && s.nomorUrut <= rangeEnd
    );
    const usedSet = new Set(suratInBlock.map((s) => s.nomorUrut));
    const dates = Array.from(
      new Set(suratInBlock.map((s) => s.tanggalSurat).filter(Boolean))
    ).sort();

    const usedNumbers: number[] = [];
    const availableNumbers: number[] = [];

    for (let n = rangeStart; n <= rangeEnd; n++) {
      if (usedSet.has(n)) {
        usedNumbers.push(n);
      } else {
        availableNumbers.push(n);
      }
    }

    blocks.push({
      blockIndex: b,
      rangeStart,
      rangeEnd,
      dates,
      primaryDate: dates[0] || null,
      usedNumbers,
      availableNumbers,
      isFull: availableNumbers.length === 0,
    });
  }

  return blocks;
}

export const DEFAULT_DPA_2026 = "DPA/A.1/1.02.0.00.0.00.02.0000/001/2026";

/**
 * Mengambil default Nomor DPA untuk tahun tertentu berdasarkan data surat tugas
 * yang pernah diisi pada tahun tersebut (mengabaikan surat tanpa Nomor DPA).
 */
export function getDefaultNomorDpaForYear(
  allSurat: SuratTugas[],
  year: number
): string {
  const yearSuratWithDpa = getSuratInYear(allSurat, year).filter((s) =>
    Boolean(s.nomorDpa?.trim())
  );

  if (yearSuratWithDpa.length > 0) {
    const sorted = [...yearSuratWithDpa].sort((a, b) => {
      const timeA = a.createdAt || a.tanggalSurat || "";
      const timeB = b.createdAt || b.tanggalSurat || "";
      if (timeA !== timeB) return timeB.localeCompare(timeA);
      return (b.nomorUrut || 0) - (a.nomorUrut || 0);
    });
    return sorted[0].nomorDpa.trim();
  }

  return year === 2026 ? DEFAULT_DPA_2026 : "";
}
