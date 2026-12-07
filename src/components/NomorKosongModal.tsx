"use client";

import React, { useMemo, useState } from "react";
import { SuratTugas } from "@/types/surat";
import {
  formatPadNomor,
  getEmptySlotBlocks,
  getYearFromDate,
  MAX_SURAT_PER_HARI,
} from "@/lib/nomor-surat";
import { formatTanggalIndo, cn } from "@/lib/utils";
import { Calendar, CheckCircle2, ChevronDown, Hash, X } from "lucide-react";

interface NomorKosongModalProps {
  isOpen: boolean;
  onClose: () => void;
  suratList: SuratTugas[];
  onUseSlot: (tanggalSurat: string, nomorUrut: number) => void;
}

export function NomorKosongModal({
  isOpen,
  onClose,
  suratList,
  onUseSlot,
}: NomorKosongModalProps) {
  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    for (const s of suratList) {
      const y = getYearFromDate(s.tanggalSurat);
      if (y) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [suratList, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [onlyShowAvailable, setOnlyShowAvailable] = useState<boolean>(false);

  const blocks = useMemo(
    () => getEmptySlotBlocks(suratList, selectedYear),
    [suratList, selectedYear]
  );

  const filteredBlocks = useMemo(
    () => (onlyShowAvailable ? blocks.filter((b) => !b.isFull) : blocks),
    [blocks, onlyShowAvailable]
  );

  const totalAvailable = useMemo(
    () => blocks.reduce((sum, b) => sum + b.availableNumbers.length, 0),
    [blocks]
  );

  if (!isOpen) return null;

  const fallbackDate = `${selectedYear}-01-01`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header Modal */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-gray-200 flex items-start justify-between gap-3">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl shrink-0">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">
                Daftar Jadwal &amp; Nomor Surat Kosong
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                Kuota maksimal {MAX_SURAT_PER_HARI} nomor/hari aktif. Pilih nomor kosong untuk kegiatan lampau yang belum dibuatkan surat tugas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-white/80 transition shrink-0"
            aria-label="Tutup modal nomor kosong"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-5 py-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-gray-600">Tahun:</span>
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                aria-label="Pilih tahun"
                className="appearance-none pl-3 pr-8 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-800 focus:ring-2 focus:ring-emerald-500 outline-hidden cursor-pointer transition"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
              {totalAvailable} slot kosong
            </span>
          </div>

          <label className="inline-flex items-center space-x-2 text-xs font-medium text-gray-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyShowAvailable}
              onChange={(e) => setOnlyShowAvailable(e.target.checked)}
              className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Hanya tampilkan blok yang masih kosong</span>
          </label>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {filteredBlocks.length === 0 ? (
            <div className="text-center py-10">
              <CheckCircle2 className="w-10 h-10 text-emerald-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-800">
                {blocks.length === 0
                  ? `Belum ada surat tugas pada tahun ${selectedYear}`
                  : "Semua blok sudah penuh (30/30 terpakai)"}
              </p>
              <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                {blocks.length === 0
                  ? "Surat tugas pertama yang dibuat akan otomatis menggunakan Nomor 01 (Blok 01–30)."
                  : "Buat surat tugas baru pada tanggal hari ini untuk membuka blok 30 nomor berikutnya."}
              </p>
            </div>
          ) : (
            filteredBlocks.map((block) => (
              <div
                key={block.blockIndex}
                className={cn(
                  "p-3.5 sm:p-4 rounded-xl border space-y-3",
                  block.isFull
                    ? "bg-gray-50 border-gray-200"
                    : "bg-white border-emerald-200 shadow-xs"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs sm:text-sm font-bold text-gray-900">
                        Hari Aktif {block.blockIndex + 1} (Nomor{" "}
                        {formatPadNomor(block.rangeStart)} –{" "}
                        {formatPadNomor(block.rangeEnd)})
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-xs text-gray-500 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>
                        {block.dates.length > 0
                          ? block.dates.map(formatTanggalIndo).join(", ")
                          : "Belum ada surat pada blok ini (bebas pilih tanggal sebelum blok berikutnya)"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-start sm:self-auto shrink-0">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] font-bold",
                        block.isFull
                          ? "bg-gray-200 text-gray-700"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      )}
                    >
                      Terpakai {block.usedNumbers.length}/{MAX_SURAT_PER_HARI}
                    </span>
                    {!block.isFull && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        {block.availableNumbers.length} Kosong
                      </span>
                    )}
                  </div>
                </div>

                {!block.isFull && (
                  <div>
                    <p className="text-[11px] text-gray-500 mb-2">
                      Klik salah satu nomor di bawah untuk langsung membuat surat dengan nomor tersebut:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {block.availableNumbers.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            onUseSlot(block.primaryDate || fallbackDate, num);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 transition cursor-pointer"
                          title={`Pakai nomor urut ${formatPadNomor(num)}`}
                        >
                          #{formatPadNomor(num)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-gray-50 border-t border-gray-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 rounded-xl transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
