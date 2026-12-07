"use client";

import React, { useMemo, useState } from "react";
import { DAFTAR_SUMBER_DANA, SuratTugas } from "@/types/surat";
import { getYearFromDate } from "@/lib/nomor-surat";
import {
  BULAN_OPTIONS,
  RekapDateMode,
  buildRekapSpdRows,
  getMonthLabel,
} from "@/lib/rekap-utils";
import { exportRekapSpdToExcel } from "@/lib/rekap-excel-export";
import { formatTanggalIndo } from "@/lib/utils";
import {
  Calendar,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Info,
  MapPin,
  Search,
  Users,
} from "lucide-react";

interface RekapViewProps {
  suratList: SuratTugas[];
  onOpenSpdBySuratId: (suratId: string) => void;
}

export function RekapView({ suratList, onOpenSpdBySuratId }: RekapViewProps) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = String(now.getMonth() + 1).padStart(2, "0");

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    for (const s of suratList) {
      const y = getYearFromDate(s.tanggalSurat);
      if (y) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [suratList, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedDana, setSelectedDana] = useState<string>("ALL");
  const [dateMode, setDateMode] = useState<RekapDateMode>("per_desa");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const rekapResult = useMemo(
    () =>
      buildRekapSpdRows(suratList, {
        year: selectedYear,
        month: selectedMonth,
        sumberDana: selectedDana,
        dateMode,
      }),
    [suratList, selectedYear, selectedMonth, selectedDana, dateMode]
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rekapResult.rows;

    return rekapResult.rows
      .filter(
        (r) =>
          r.namaPegawai.toLowerCase().includes(q) ||
          r.nomorSpd.toLowerCase().includes(q) ||
          r.nomorSuratTugas.toLowerCase().includes(q) ||
          r.tempatTujuan.toLowerCase().includes(q) ||
          r.maksudPerjalanan.toLowerCase().includes(q)
      )
      .map((r, idx) => ({ ...r, no: idx + 1 }));
  }, [rekapResult.rows, searchTerm]);

  const handleDownloadExcel = async () => {
    if (filteredRows.length === 0) return;
    setIsExporting(true);
    try {
      await exportRekapSpdToExcel({
        rows: filteredRows,
        year: selectedYear,
        month: selectedMonth,
        sumberDana: selectedDana,
        totalSpdCount: rekapResult.totalSpdCount,
      });
    } catch (err) {
      console.error("Gagal export rekap SPD:", err);
      alert("Terjadi kesalahan saat mengekspor rekap SPD ke Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Tombol Download */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Rekap Bulanan Surat Perjalanan Dinas (SPD)</span>
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Rekap dipecah per desa tujuan: jika 1 SPD mengunjungi 4 desa, maka tampil 4 baris kunjungan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadExcel}
          disabled={filteredRows.length === 0 || isExporting}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition inline-flex items-center justify-center space-x-2 shrink-0 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>
            {isExporting ? "Menyiapkan Excel..." : "Download Excel (.xlsx)"}
          </span>
        </button>
      </div>

      {/* Kartu Statistik Periode */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs flex items-center space-x-3.5">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900 leading-tight">
              {filteredRows.length}
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Total Baris Rekap (Per Desa)
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs flex items-center space-x-3.5">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900 leading-tight">
              {rekapResult.totalSpdCount}
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Total SPD Terekap ({getMonthLabel(selectedMonth)} {selectedYear})
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs flex items-center space-x-3.5">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900 leading-tight">
              {rekapResult.uniquePegawaiCount}
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Pegawai Bertugas
            </div>
          </div>
        </div>
      </div>

      {/* Panel Filter */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Bulan */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Bulan
            </label>
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="appearance-none w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden cursor-pointer transition"
              >
                {BULAN_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Tahun */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Tahun
            </label>
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="appearance-none w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden cursor-pointer transition"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Sumber Dana */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Sumber Dana
            </label>
            <div className="relative">
              <select
                value={selectedDana}
                onChange={(e) => setSelectedDana(e.target.value)}
                className="appearance-none w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden cursor-pointer transition"
              >
                <option value="ALL">Semua Sumber Dana</option>
                {DAFTAR_SUMBER_DANA.map((dana) => (
                  <option key={dana} value={dana}>
                    {dana}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Mode Tanggal & Lama Tugas */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Tanggal &amp; Lama Tugas
            </label>
            <div className="relative">
              <select
                value={dateMode}
                onChange={(e) => setDateMode(e.target.value as RekapDateMode)}
                className="appearance-none w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden cursor-pointer transition"
              >
                <option value="per_desa">Per Tanggal Kunjungan Desa</option>
                <option value="total_spd">Mengikuti Total SPD</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Input Pencarian */}
        <div className="relative">
          <input
            type="text"
            placeholder="Cari nama pegawai, nomor SPD, nomor surat tugas, atau desa tujuan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden transition"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Info jika ada surat tugas di periode ini yang belum digenerate SPD */}
      {rekapResult.uncreatedSpdCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-start space-x-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Terdapat <strong>{rekapResult.uncreatedSpdCount} Surat Tugas</strong>{" "}
            pada periode ini yang belum di-generate SPD-nya sehingga belum masuk ke tabel rekap. Buka menu{" "}
            <strong>Daftar Surat → SPD</strong> untuk mengunci nomor SPD-nya terlebih dahulu.
          </span>
        </div>
      )}

      {/* Tabel Pratinjau 11 Kolom */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm sm:text-base font-bold text-gray-800">
              Belum ada data SPD pada periode ini
            </h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
              {searchTerm
                ? "Tidak ada baris rekap yang cocok dengan kata kunci pencarian Anda."
                : "Generate SPD terlebih dahulu dari Daftar Surat Tugas agar datanya muncul di rekap bulanan."}
            </p>
          </div>
        ) : (
          <>
            <div className="lg:hidden px-4 py-2 bg-gray-50 border-b border-gray-200 text-[11px] text-gray-500 text-center">
              ↔ Geser tabel ke samping untuk melihat seluruh 11 kolom rekap
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[1150px]">
                <thead>
                  <tr className="bg-emerald-50/70 border-b border-gray-200 text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                    <th className="px-3 py-3 text-center w-12">No</th>
                    <th className="px-3 py-3">Nomor Surat Tugas</th>
                    <th className="px-3 py-3">Nomor SPD</th>
                    <th className="px-3 py-3">Nama Pegawai</th>
                    <th className="px-3 py-3">NIP</th>
                    <th className="px-3 py-3">Golongan/Pangkat</th>
                    <th className="px-3 py-3 min-w-[220px]">Maksud Perjalanan</th>
                    <th className="px-3 py-3">Tempat Tujuan</th>
                    <th className="px-3 py-3 text-center">Lama Tugas</th>
                    <th className="px-3 py-3 text-center">Tgl Berangkat</th>
                    <th className="px-3 py-3 text-center">Tgl Kembali</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                  {filteredRows.map((row) => (
                    <tr
                      key={`${row.suratId}-${row.nomorUrutSpd}-${row.no}`}
                      className="hover:bg-gray-50/80 transition"
                    >
                      <td className="px-3 py-3 text-center font-semibold text-gray-500 align-top">
                        {row.no}
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold text-emerald-700 align-top whitespace-nowrap">
                        {row.nomorSuratTugas}
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenSpdBySuratId(row.suratId)}
                          className="font-mono font-bold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                          title="Buka dokumen SPD"
                        >
                          {row.nomorSpd}
                        </button>
                      </td>
                      <td className="px-3 py-3 font-semibold text-gray-900 align-top">
                        {row.namaPegawai}
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] align-top whitespace-nowrap">
                        {row.nip}
                      </td>
                      <td className="px-3 py-3 align-top">
                        {row.golonganPangkat}
                      </td>
                      <td className="px-3 py-3 align-top leading-snug">
                        {row.maksudPerjalanan}
                      </td>
                      <td className="px-3 py-3 font-medium text-emerald-800 align-top">
                        {row.tempatTujuan}
                      </td>
                      <td className="px-3 py-3 text-center align-top whitespace-nowrap">
                        {row.lamaTugas}
                      </td>
                      <td className="px-3 py-3 text-center align-top whitespace-nowrap">
                        {formatTanggalIndo(row.tanggalBerangkat)}
                      </td>
                      <td className="px-3 py-3 text-center align-top whitespace-nowrap">
                        {formatTanggalIndo(row.tanggalKembali)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
