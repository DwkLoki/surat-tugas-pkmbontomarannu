"use client";

import React, { useState, useMemo } from "react";
import { SuratTugas, DAFTAR_SUMBER_DANA } from "@/types/surat";
import { formatTanggalIndo, formatDaftarTanggal } from "@/lib/utils";
import { getEmptySlotBlocks } from "@/lib/nomor-surat";
import { NomorKosongModal } from "./NomorKosongModal";
import {
  FileText,
  Printer,
  Download,
  Edit3,
  Trash2,
  Search,
  Filter,
  Users,
  MapPin,
  Calendar,
  Layers,
  Clock,
  ChevronDown,
  Hash,
  FileSpreadsheet,
} from "lucide-react";

interface SuratTableProps {
  suratList: SuratTugas[];
  onView: (surat: SuratTugas) => void;
  onEdit: (surat: SuratTugas) => void;
  onDelete: (surat: SuratTugas) => void;
  onDownloadExcel: (surat: SuratTugas) => void;
  onCreateNew: () => void;
  onUseEmptySlot: (tanggalSurat: string, nomorUrut: number) => void;
  onOpenSpd: (surat: SuratTugas) => void;
}

export function SuratTable({
  suratList,
  onView,
  onEdit,
  onDelete,
  onDownloadExcel,
  onCreateNew,
  onUseEmptySlot,
  onOpenSpd,
}: SuratTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDana, setSelectedDana] = useState<string>("ALL");
  const [isEmptySlotModalOpen, setIsEmptySlotModalOpen] = useState(false);

  const totalEmptySlots = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return getEmptySlotBlocks(suratList, currentYear).reduce(
      (sum, b) => sum + b.availableNumbers.length,
      0
    );
  }, [suratList]);

  // Filtering
  const filteredList = useMemo(() => {
    return suratList.filter((s) => {
      const matchSearch =
        s.nomorSurat?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.maksudPerjalanan?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.tempatTujuan?.some((t) =>
          t.toLowerCase().includes(searchTerm.toLowerCase())
        ) ||
        s.petugasDitugaskan?.some((p) =>
          p.nama?.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const matchDana =
        selectedDana === "ALL" || s.dibebankanPada === selectedDana;

      return matchSearch && matchDana;
    });
  }, [suratList, searchTerm, selectedDana]);

  // Statistik Ringkas
  const totalSurat = suratList.length;
  const totalJkn = suratList.filter(
    (s) => s.dibebankanPada === "JKN Kapitasi"
  ).length;
  const totalBok = suratList.filter((s) =>
    s.dibebankanPada?.toLowerCase().includes("bok")
  ).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* KARTU STATISTIK */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex items-center space-x-3.5 sm:space-x-4">
          <div className="p-2.5 sm:p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">
              {totalSurat}
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Total Surat Tugas Terbit
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex items-center space-x-3.5 sm:space-x-4">
          <div className="p-2.5 sm:p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
            <Layers className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">
              {totalJkn}
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Sumber Dana JKN Kapitasi
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs flex items-center space-x-3.5 sm:space-x-4">
          <div className="p-2.5 sm:p-3 bg-amber-50 text-amber-600 rounded-xl shrink-0">
            <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">
              {totalBok}
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Sumber Dana BOK DAK Non Fisik
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & PENCARIAN */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
        {/* Input Pencarian */}
        <div className="relative w-full md:w-80 lg:w-96">
          <input
            type="text"
            placeholder="Cari nomor surat, nama pegawai, atau tujuan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden transition"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        {/* Filter Sumber Dana & Tombol Aksi */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 justify-between md:justify-end">
          <div className="flex items-center space-x-1.5 sm:space-x-2 flex-1 md:flex-initial min-w-[160px]">
            <Filter className="w-4 h-4 text-gray-400 shrink-0" />
            <div className="relative flex-1 md:flex-initial min-w-0">
              <select
                value={selectedDana}
                onChange={(e) => setSelectedDana(e.target.value)}
                className="w-full md:w-auto appearance-none pl-3 pr-8 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden cursor-pointer transition truncate"
              >
                <option value="ALL">Semua Sumber Dana</option>
                {DAFTAR_SUMBER_DANA.map((dana) => (
                  <option key={dana} value={dana}>
                    {dana}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEmptySlotModalOpen(true)}
              className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs sm:text-sm font-bold rounded-xl transition shrink-0 flex items-center space-x-1.5"
              title="Cek dan gunakan nomor surat kosong dari hari sebelumnya"
            >
              <Hash className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
              <span>Nomor Kosong</span>
              {totalEmptySlots > 0 && (
                <span className="px-1.5 py-0.5 bg-amber-200/80 text-amber-900 rounded-full text-[10px] font-extrabold leading-none">
                  {totalEmptySlots}
                </span>
              )}
            </button>

            <button
              onClick={onCreateNew}
              className="px-3 sm:px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition shrink-0 flex items-center space-x-1"
            >
              <span>+ Buat Surat</span>
            </button>
          </div>
        </div>
      </div>

      {/* KATALOG DAFTAR SURAT (RESPONSIVE: CARDS DI MOBILE, TABLE DI DESKTOP) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {filteredList.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <FileText className="w-10 h-10 sm:w-12 sm:h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm sm:text-base font-bold text-gray-800">
              Belum ada surat tugas ditemukan
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              {searchTerm || selectedDana !== "ALL"
                ? "Tidak ada hasil yang sesuai dengan kata kunci atau filter pencarian Anda."
                : "Mulai buat surat tugas pertama Anda dengan menekan tombol di bawah."}
            </p>
            {searchTerm || selectedDana !== "ALL" ? (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedDana("ALL");
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition"
              >
                Reset Filter
              </button>
            ) : (
              <button
                onClick={onCreateNew}
                className="mt-4 px-4 sm:px-5 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl transition shadow-xs"
              >
                Buat Surat Tugas Baru
              </button>
            )}
          </div>
        ) : (
          <>
            {/* TAMPILAN MOBILE CARDS (< md: 375px sampai 767px) */}
            <div className="md:hidden divide-y divide-gray-100">
              {filteredList.map((surat) => (
                <div
                  key={surat.id}
                  className="p-3.5 sm:p-4 space-y-3 hover:bg-gray-50/70 transition"
                >
                  {/* Header Card: Nomor Surat & Sumber Dana Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono font-bold text-emerald-700 text-xs sm:text-sm block truncate">
                        {surat.nomorSurat}
                      </span>
                      <div className="text-[11px] text-gray-500 mt-0.5 flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-gray-400 shrink-0" />
                        <span>{formatTanggalIndo(surat.tanggalSurat)}</span>
                      </div>
                    </div>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {surat.dibebankanPada}
                    </span>
                  </div>

                  {/* Maksud & Tujuan */}
                  <div className="text-xs text-gray-900 bg-gray-50/80 p-2.5 rounded-xl border border-gray-100 space-y-1">
                    <div className="font-semibold text-gray-800 line-clamp-2 leading-snug">
                      {surat.maksudPerjalanan}
                    </div>
                    <div className="flex items-center space-x-1 text-emerald-800 text-[11px] pt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-medium truncate">
                        {(surat.tempatTujuan || []).join(", ")}
                      </span>
                    </div>
                  </div>

                  {/* Petugas & Tanggal Pelaksanaan */}
                  <div className="space-y-1 text-xs text-gray-600 pt-0.5">
                    <div className="flex items-center space-x-1.5 text-[11px]">
                      <Users className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="font-medium text-gray-800 truncate">
                        {surat.petugasDitugaskan?.[0]?.nama || "-"}
                        {(surat.petugasDitugaskan?.length || 0) > 1 && (
                          <span className="text-emerald-700 font-semibold ml-1">
                            +{surat.petugasDitugaskan!.length - 1} lainnya
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 pl-5">
                      <span className="truncate">
                        {formatDaftarTanggal(surat.tanggalPerjalanan)}
                      </span>
                      <span className="font-medium shrink-0 ml-2">
                        {surat.lamanya}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons Toolbar */}
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-1.5">
                    <button
                      onClick={() => onView(surat)}
                      className="flex-1 inline-flex items-center justify-center space-x-1.5 py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Lihat & Cetak</span>
                    </button>

                    <button
                      onClick={() => onOpenSpd(surat)}
                      className="inline-flex items-center space-x-1 py-1.5 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition shrink-0"
                      title="Generate / Cetak SPD"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>SPD</span>
                    </button>

                    <button
                      onClick={() => onDownloadExcel(surat)}
                      className="p-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition"
                      title="Unduh Excel (.xlsx)"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onEdit(surat)}
                      className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
                      title="Edit Surat"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onDelete(surat)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                      title="Hapus Surat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* TAMPILAN TABEL DESKTOP (md: 768px ke atas) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-700">
                <thead className="bg-gray-50/80 text-xs uppercase text-gray-500 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-4 w-48">No. & Tanggal Surat</th>
                    <th className="px-4 py-4 w-60 lg:w-64">Petugas Ditugaskan</th>
                    <th className="px-4 py-4">Maksud & Tujuan Perjalanan</th>
                    <th className="px-4 py-4 w-40 lg:w-44">Jadwal & Sumber Dana</th>
                    <th className="px-5 py-4 text-right w-36 lg:w-44">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredList.map((surat) => (
                    <tr
                      key={surat.id}
                      className="hover:bg-gray-50/80 transition group"
                    >
                      {/* No & Tanggal Surat */}
                      <td className="px-5 py-4 align-top">
                        <div className="font-mono font-bold text-emerald-700 text-xs sm:text-sm">
                          {surat.nomorSurat}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-gray-400 shrink-0" />
                          <span>{formatTanggalIndo(surat.tanggalSurat)}</span>
                        </div>
                      </td>

                      {/* Petugas Ditugaskan */}
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          {(surat.petugasDitugaskan || []).map((p, idx) => (
                            <div
                              key={idx}
                              className="text-xs font-medium text-gray-900 flex items-center space-x-1.5"
                            >
                              <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="truncate">{p.nama}</span>
                            </div>
                          ))}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-1.5 flex items-center space-x-1">
                          <Users className="w-3 h-3 text-gray-400 shrink-0" />
                          <span>
                            {surat.petugasDitugaskan?.length || 0} orang ditugaskan
                          </span>
                        </div>
                      </td>

                      {/* Maksud & Tujuan */}
                      <td className="px-4 py-4 align-top">
                        <div className="text-xs font-semibold text-gray-900 leading-snug line-clamp-2">
                          {surat.maksudPerjalanan}
                        </div>
                        <div className="text-[11px] text-gray-600 mt-1.5 flex items-center space-x-1">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="font-medium text-emerald-800 line-clamp-1">
                            {(surat.tempatTujuan || []).join(", ")}
                          </span>
                        </div>
                      </td>

                      {/* Jadwal & Sumber Dana */}
                      <td className="px-4 py-4 align-top space-y-1.5">
                        <div className="text-xs font-medium text-gray-800">
                          {formatDaftarTanggal(surat.tanggalPerjalanan)}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          Durasi: {surat.lamanya}
                        </div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {surat.dibebankanPada}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td className="px-5 py-4 align-top text-right">
                        <div className="flex items-center justify-end space-x-1">
                          {/* Tombol Cetak / PDF */}
                          <button
                            onClick={() => onView(surat)}
                            className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg transition"
                            title="Lihat & Cetak Surat / Simpan PDF"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {/* Tombol Generate / Cetak SPD */}
                          <button
                            onClick={() => onOpenSpd(surat)}
                            className="px-2 py-1.5 text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition inline-flex items-center space-x-1 text-[11px] font-bold"
                            title={
                              surat.spdData?.items?.length
                                ? `Lihat / Cetak SPD (${surat.spdData.items.length} Pegawai)`
                                : "Generate SPD"
                            }
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>SPD</span>
                          </button>

                          {/* Tombol Unduh Excel */}
                          <button
                            onClick={() => onDownloadExcel(surat)}
                            className="p-2 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition"
                            title="Unduh File Excel (.xlsx Asli)"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Tombol Edit */}
                          <button
                            onClick={() => onEdit(surat)}
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
                            title="Edit Surat"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* Tombol Hapus */}
                          <button
                            onClick={() => onDelete(surat)}
                            className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                            title="Hapus Surat"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal Daftar Nomor Kosong */}
      <NomorKosongModal
        isOpen={isEmptySlotModalOpen}
        onClose={() => setIsEmptySlotModalOpen(false)}
        suratList={suratList}
        onUseSlot={onUseEmptySlot}
      />
    </div>
  );
}
