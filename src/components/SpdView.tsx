"use client";

import React, { useMemo, useState } from "react";
import { SpdData, SuratTugas } from "@/types/surat";
import { DAFTAR_PENANDATANGAN } from "@/data/penandatangan";
import { SpdDocument } from "./SpdDocument";
import { exportSpdToExcel } from "@/lib/spd-excel-export";
import {
  generateNomorSpd,
  validateSpdNomorItems,
  SPD_INSTANSI_NAME,
  SPD_TEMPAT_DIKELUARKAN,
} from "@/lib/spd-utils";
import { getYearFromDate } from "@/lib/nomor-surat";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  FileText,
  Printer,
  Save,
  ShieldAlert,
} from "lucide-react";

interface SpdViewProps {
  surat: SuratTugas;
  allSurat: SuratTugas[];
  initialSpdData: SpdData;
  missingColumnWarning?: boolean;
  onSaveSpd: (spdData: SpdData) => Promise<void>;
  onBack: () => void;
  onViewSuratTugas: () => void;
}

const SQL_MIGRATION_SNIPPET = `alter table public.surat_tugas
add column if not exists spd_data jsonb;`;

export function SpdView({
  surat,
  allSurat,
  initialSpdData,
  missingColumnWarning,
  onSaveSpd,
  onBack,
  onViewSuratTugas,
}: SpdViewProps) {
  const [spdData, setSpdData] = useState<SpdData>(initialSpdData);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(
    JSON.stringify(initialSpdData)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isConfigExpanded, setIsConfigExpanded] = useState(true);
  const [copiedSql, setCopiedSql] = useState(false);

  const isDirty = JSON.stringify(spdData) !== savedSnapshot;
  const tahun = getYearFromDate(surat.tanggalSurat) ?? new Date().getFullYear();

  const validation = useMemo(
    () =>
      validateSpdNomorItems(allSurat, tahun, spdData.items || [], surat.id),
    [allSurat, tahun, spdData.items, surat.id]
  );

  const handleFieldChange = (
    field: keyof Omit<SpdData, "pejabatMemerintahkan" | "items">,
    value: string
  ) => {
    setSpdData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNomorUrutSpdChange = (index: number, rawValue: string) => {
    const parsed = parseInt(rawValue, 10) || 1;
    setSpdData((prev) => {
      const nextItems = [...prev.items];
      if (!nextItems[index]) return prev;
      nextItems[index] = {
        ...nextItems[index],
        nomorUrutSpd: parsed,
        nomorSpd: generateNomorSpd(parsed, surat.tanggalSurat),
      };
      return { ...prev, items: nextItems };
    });
  };

  const handleNomorSpdTextChange = (index: number, value: string) => {
    setSpdData((prev) => {
      const nextItems = [...prev.items];
      if (!nextItems[index]) return prev;
      nextItems[index] = {
        ...nextItems[index],
        nomorSpd: value,
      };
      return { ...prev, items: nextItems };
    });
  };

  const saveIfNeeded = async (): Promise<boolean> => {
    if (!validation.valid) {
      alert(validation.message || "Nomor SPD tidak valid atau duplikat.");
      return false;
    }
    if (!isDirty) return true;

    setIsSaving(true);
    try {
      const normalized: SpdData = {
        ...spdData,
        lembarKe: spdData.lembarKe.trim() || "-",
        kodeNo: spdData.kodeNo.trim() || "-",
        tingkatBiaya: spdData.tingkatBiaya.trim() || "-",
        alatAngkutan: spdData.alatAngkutan.trim() || "-",
        pengikut: spdData.pengikut.trim() || "-",
        akunAnggaran: spdData.akunAnggaran.trim() || "-",
        keteranganLain: spdData.keteranganLain.trim() || "-",
      };
      await onSaveSpd(normalized);
      setSpdData(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan data SPD.";
      alert(message);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = async () => {
    const ok = await saveIfNeeded();
    if (ok) {
      window.print();
    }
  };

  const handleDownloadExcel = async () => {
    const ok = await saveIfNeeded();
    if (!ok) return;
    setIsExporting(true);
    try {
      await exportSpdToExcel(surat, spdData);
    } catch (err) {
      console.error("Gagal export Excel SPD:", err);
      alert("Terjadi kesalahan saat mengekspor SPD ke Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const copySql = () => {
    navigator.clipboard.writeText(SQL_MIGRATION_SNIPPET);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const petugasList = surat.petugasDitugaskan || [];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Action Bar (Hidden on print) */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center space-x-2 text-xs sm:text-sm font-semibold text-gray-700 hover:text-gray-900 px-3 py-2 rounded-xl hover:bg-gray-100 transition"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>
              Kembali<span className="hidden sm:inline"> ke Katalog</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onViewSuratTugas}
            className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 rounded-xl transition"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Lihat Surat Tugas</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={saveIfNeeded}
            disabled={isSaving || !validation.valid || !isDirty}
            className={cn(
              "col-span-2 sm:col-span-1 inline-flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition border",
              isDirty && validation.valid
                ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300"
                : "bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed"
            )}
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>
              {isSaving
                ? "Menyimpan..."
                : isDirty
                ? "Simpan Perubahan SPD"
                : "SPD Tersimpan"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={isExporting || !validation.valid}
            className="col-span-1 inline-flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 transition border border-teal-200 disabled:opacity-50"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{isExporting ? "Membuat..." : "Excel SPD (.xlsx)"}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!validation.valid}
            className="col-span-1 inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition shadow-xs disabled:opacity-50"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Cetak / PDF SPD</span>
          </button>
        </div>
      </div>

      {/* Peringatan jika kolom spd_data belum ditambahkan ke Supabase */}
      {missingColumnWarning && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs text-amber-900 space-y-2 print:hidden">
          <div className="flex items-start space-x-2">
            <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">
                Kolom <code>spd_data</code> belum ada di tabel <code>surat_tugas</code> Supabase Anda
              </p>
              <p className="mt-0.5 text-amber-800">
                SPD tetap dapat dicetak/diunduh sekarang, namun agar nomor SPD tersimpan permanen ke cloud, jalankan SQL berikut di <strong>Supabase SQL Editor</strong>:
              </p>
            </div>
            <button
              type="button"
              onClick={copySql}
              className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-amber-300 rounded-lg font-semibold text-amber-900 hover:bg-amber-100 shrink-0"
            >
              {copiedSql ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy SQL</span>
                </>
              )}
            </button>
          </div>
          <pre className="bg-slate-900 text-emerald-300 p-2.5 rounded-lg font-mono text-[11px] overflow-x-auto">
            {SQL_MIGRATION_SNIPPET}
          </pre>
        </div>
      )}

      {/* Panel Konfigurasi Fleksibel SPD (Hidden on print) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden print:hidden">
        <button
          type="button"
          onClick={() => setIsConfigExpanded((prev) => !prev)}
          className="w-full px-4 sm:px-5 py-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-gray-200 flex items-center justify-between text-left"
        >
          <div>
            <h2 className="text-sm sm:text-base font-bold text-gray-900">
              Isian Fleksibel SPD ({petugasList.length} Pegawai &bull;{" "}
              {petugasList.length * 2} Halaman F4)
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Sumber Surat Tugas: <strong className="font-mono">{surat.nomorSurat}</strong> &bull; Tempat Berangkat: <strong>{SPD_INSTANSI_NAME}</strong> &bull; Dikeluarkan di: <strong>{SPD_TEMPAT_DIKELUARKAN}</strong>
            </p>
          </div>
          {isConfigExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-500 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-500 shrink-0" />
          )}
        </button>

        {isConfigExpanded && (
          <div className="p-4 sm:p-5 space-y-5">
            {!validation.valid && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{validation.message}</span>
              </div>
            )}

            {/* Baris Input Umum (Berlaku untuk seluruh pegawai di surat ini) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Pejabat Berwenang yang Memerintahkan
                </label>
                <div className="relative">
                  <select
                    value={spdData.pejabatMemerintahkan.id}
                    onChange={(e) => {
                      const found = DAFTAR_PENANDATANGAN.find(
                        (p) => p.id === e.target.value
                      );
                      if (found) {
                        setSpdData((prev) => ({
                          ...prev,
                          pejabatMemerintahkan: found,
                        }));
                      }
                    }}
                    className="appearance-none w-full pl-3.5 pr-9 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden cursor-pointer transition"
                  >
                    {DAFTAR_PENANDATANGAN.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama} ({p.jabatan})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <p className="text-[11px] text-gray-500 mt-1">
                  Pada baris 1 SPD hanya dicetak jabatannya:{" "}
                  <strong>{spdData.pejabatMemerintahkan.jabatan}</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Lembar ke
                </label>
                <input
                  type="text"
                  value={spdData.lembarKe}
                  onChange={(e) => handleFieldChange("lembarKe", e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Kode No.
                </label>
                <input
                  type="text"
                  value={spdData.kodeNo}
                  onChange={(e) => handleFieldChange("kodeNo", e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Tingkat Biaya Perjalanan Dinas
                </label>
                <input
                  type="text"
                  value={spdData.tingkatBiaya}
                  onChange={(e) =>
                    handleFieldChange("tingkatBiaya", e.target.value)
                  }
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Alat Angkutan yang Dipergunakan
                </label>
                <input
                  type="text"
                  value={spdData.alatAngkutan}
                  onChange={(e) =>
                    handleFieldChange("alatAngkutan", e.target.value)
                  }
                  placeholder="Contoh: Roda Dua"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Pengikut
                </label>
                <input
                  type="text"
                  value={spdData.pengikut}
                  onChange={(e) => handleFieldChange("pengikut", e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Akun (Pembebanan Anggaran)
                </label>
                <input
                  type="text"
                  value={spdData.akunAnggaran}
                  onChange={(e) =>
                    handleFieldChange("akunAnggaran", e.target.value)
                  }
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Keterangan lain-lain (tersedia ruang 2–3 baris pada cetak)
                </label>
                <textarea
                  rows={2}
                  value={spdData.keteranganLain}
                  onChange={(e) =>
                    handleFieldChange("keteranganLain", e.target.value)
                  }
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>
            </div>

            {/* Daftar Penomoran SPD per Pegawai */}
            <div className="pt-3 border-t border-gray-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2.5">
                Penomoran SPD Masing-Masing Pegawai (Urut Lintas Surat per Tahun)
              </h3>
              <div className="space-y-2">
                {petugasList.map((petugas, idx) => {
                  const item = spdData.items[idx];
                  if (!item) return null;
                  return (
                    <div
                      key={`${petugas.id}-${idx}`}
                      className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3"
                    >
                      <div className="flex items-center space-x-2 flex-1 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-gray-800 truncate">
                          {petugas.nama}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2 pl-8 sm:pl-0">
                        <label className="text-[11px] font-semibold text-gray-500 shrink-0">
                          No. Urut:
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.nomorUrutSpd}
                          onChange={(e) =>
                            handleNomorUrutSpdChange(idx, e.target.value)
                          }
                          className="w-20 px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-bold focus:ring-2 focus:ring-emerald-500 outline-hidden"
                        />
                        <input
                          type="text"
                          value={item.nomorSpd}
                          onChange={(e) =>
                            handleNomorSpdTextChange(idx, e.target.value)
                          }
                          className="w-48 sm:w-56 px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-emerald-500 outline-hidden"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tips Cetak */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 print:hidden">
        💡 <strong>Tips Cetak SPD:</strong> Klik tombol{" "}
        <em>Cetak / PDF SPD</em>. Browser otomatis menyusun{" "}
        <strong>{petugasList.length * 2} halaman ukuran F4</strong> (2 halaman
        per pegawai). Pastikan ukuran kertas pada dialog cetak sesuai (F4 /
        215×330mm).
      </div>

      {/* Pratinjau Seluruh Dokumen SPD */}
      <div className="space-y-8 print:space-y-0">
        <div className="md:hidden text-center text-[11px] text-gray-500 print:hidden">
          ↔ Geser ke samping untuk melihat lembar SPD penuh
        </div>

        {petugasList.map((petugas, idx) => {
          const item = spdData.items[idx];
          if (!item) return null;

          return (
            <div
              key={`${petugas.id}-${idx}`}
              className="overflow-x-auto pb-4 print:p-0 print:m-0 print:overflow-visible"
            >
              <SpdDocument
                surat={surat}
                spdData={spdData}
                petugas={petugas}
                item={item}
                employeeIndex={idx}
                totalEmployees={petugasList.length}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
