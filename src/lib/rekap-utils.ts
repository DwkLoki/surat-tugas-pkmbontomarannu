import { SuratTugas } from "@/types/surat";
import { getYearFromDate } from "./nomor-surat";
import { getSpdDateRange, getSpdRoutePairs } from "./spd-utils";

export type RekapDateMode = "per_desa" | "total_spd";

export interface RekapSpdRow {
  no: number;
  suratId: string;
  nomorSuratTugas: string;
  nomorUrutSpd: number;
  nomorSpd: string;
  namaPegawai: string;
  nip: string;
  golonganPangkat: string;
  maksudPerjalanan: string;
  tempatTujuan: string;
  lamaTugas: string;
  tanggalBerangkat: string;
  tanggalKembali: string;
  dibebankanPada: string;
}

export const BULAN_OPTIONS = [
  { value: "ALL", label: "Semua Bulan" },
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
] as const;

export function getMonthLabel(monthValue: string): string {
  return (
    BULAN_OPTIONS.find((m) => m.value === monthValue)?.label || monthValue
  );
}

export interface BuildRekapOptions {
  year: number;
  month: string; // "ALL" | "01".."12"
  sumberDana: string; // "ALL" | SumberDana
  dateMode: RekapDateMode;
}

export interface BuildRekapResult {
  rows: RekapSpdRow[];
  totalSpdCount: number;
  uniquePegawaiCount: number;
  uncreatedSpdCount: number;
}

/**
 * Menyusun data rekap SPD bulanan yang dipecah per desa/tempat tujuan.
 * Jika 1 SPD mengunjungi 4 desa, maka pegawai tersebut muncul 4 baris sesuai urutan desa.
 */
export function buildRekapSpdRows(
  suratList: SuratTugas[],
  options: BuildRekapOptions
): BuildRekapResult {
  const { year, month, sumberDana, dateMode } = options;

  const matchingPeriodSurat = suratList.filter((s) => {
    const suratYear = getYearFromDate(s.tanggalSurat);
    if (suratYear !== year) return false;
    if (month !== "ALL" && s.tanggalSurat?.slice(5, 7) !== month) {
      return false;
    }
    if (sumberDana !== "ALL" && s.dibebankanPada !== sumberDana) {
      return false;
    }
    return true;
  });

  const suratWithSpd = matchingPeriodSurat.filter(
    (s) => s.spdData && s.spdData.items && s.spdData.items.length > 0
  );
  const uncreatedSpdCount = matchingPeriodSurat.length - suratWithSpd.length;

  interface ExpandedEntry {
    sortSpdNum: number;
    sortSuratNum: number;
    sortRouteIdx: number;
    row: Omit<RekapSpdRow, "no">;
  }

  const entries: ExpandedEntry[] = [];
  const uniqueSpdKeys = new Set<string>();
  const uniquePegawaiNames = new Set<string>();

  for (const surat of suratWithSpd) {
    const spdItems = surat.spdData?.items || [];
    const petugasList = surat.petugasDitugaskan || [];
    const { tanggalBerangkat: totalBerangkat, tanggalKembali: totalKembali } =
      getSpdDateRange(surat.tanggalPerjalanan);
    const routes = getSpdRoutePairs(
      surat.tempatTujuan,
      surat.tanggalPerjalanan
    );
    const effectiveRoutes =
      routes.length > 0
        ? routes
        : [{ tujuan: "-", tanggal: totalBerangkat }];

    petugasList.forEach((petugas, pIdx) => {
      const spdItem =
        spdItems[pIdx] ||
        spdItems.find((item) => item.pegawaiId === petugas.id);
      if (!spdItem) return;

      uniqueSpdKeys.add(`${surat.id}:${spdItem.nomorSpd}`);
      uniquePegawaiNames.add(petugas.nama);

      const nipDisplay =
        petugas.nip && petugas.nip !== "-" ? petugas.nip : "-";
      const pangkatDisplay = petugas.pangkatGol || "-";

      effectiveRoutes.forEach((route, rIdx) => {
        const usePerDesaDates =
          dateMode === "per_desa" && effectiveRoutes.length > 1;
        const lamaTugas = usePerDesaDates ? "1 (Satu) Hari" : surat.lamanya;
        const tanggalBerangkat = usePerDesaDates
          ? route.tanggal || totalBerangkat
          : totalBerangkat;
        const tanggalKembali = usePerDesaDates
          ? route.tanggal || totalKembali
          : totalKembali;

        entries.push({
          sortSpdNum: spdItem.nomorUrutSpd,
          sortSuratNum: surat.nomorUrut || 0,
          sortRouteIdx: rIdx,
          row: {
            suratId: surat.id,
            nomorSuratTugas: surat.nomorSurat,
            nomorUrutSpd: spdItem.nomorUrutSpd,
            nomorSpd: spdItem.nomorSpd,
            namaPegawai: petugas.nama,
            nip: nipDisplay,
            golonganPangkat: pangkatDisplay,
            maksudPerjalanan: surat.maksudPerjalanan,
            tempatTujuan: route.tujuan,
            lamaTugas,
            tanggalBerangkat,
            tanggalKembali,
            dibebankanPada: surat.dibebankanPada,
          },
        });
      });
    });
  }

  entries.sort((a, b) => {
    if (a.sortSpdNum !== b.sortSpdNum) return a.sortSpdNum - b.sortSpdNum;
    if (a.sortSuratNum !== b.sortSuratNum) return a.sortSuratNum - b.sortSuratNum;
    return a.sortRouteIdx - b.sortRouteIdx;
  });

  const rows: RekapSpdRow[] = entries.map((entry, idx) => ({
    no: idx + 1,
    ...entry.row,
  }));

  return {
    rows,
    totalSpdCount: uniqueSpdKeys.size,
    uniquePegawaiCount: uniquePegawaiNames.size,
    uncreatedSpdCount,
  };
}
