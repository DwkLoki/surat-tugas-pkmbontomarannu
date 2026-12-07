"use client";

import React, { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { SuratTable } from "@/components/SuratTable";
import { SuratForm } from "@/components/SuratForm";
import { SuratDetailView } from "@/components/SuratDetailView";
import { SpdView } from "@/components/SpdView";
import { RekapView } from "@/components/RekapView";
import { DeleteModal } from "@/components/DeleteModal";
import { PinLogin } from "@/components/PinLogin";
import { useIsMounted, useIsAuthenticated, clearAuthSession } from "@/lib/auth";
import {
  getSuratList,
  createSurat,
  updateSurat,
  saveSuratSpd,
  deleteSurat,
  getNextNomorUrut,
} from "@/lib/storage";
import { exportSuratToExcel } from "@/lib/excel-export";
import { buildOrSyncSpdData } from "@/lib/spd-utils";
import { SpdData, SuratTugas, SuratTugasInput } from "@/types/surat";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<
    "list" | "create" | "detail" | "spd" | "rekap"
  >("list");
  const [suratList, setSuratList] = useState<SuratTugas[]>([]);
  const [selectedSurat, setSelectedSurat] = useState<SuratTugas | null>(null);
  const [activeSpdData, setActiveSpdData] = useState<SpdData | null>(null);
  const [spdMissingColumnWarning, setSpdMissingColumnWarning] =
    useState<boolean>(false);
  const [editingSurat, setEditingSurat] = useState<SuratTugas | null>(null);
  const [prefillSlot, setPrefillSlot] = useState<{
    tanggalSurat: string;
    nomorUrut: number;
  } | null>(null);
  const [deletingSurat, setDeletingSurat] = useState<SuratTugas | null>(null);

  const [nextNomorUrut, setNextNomorUrut] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const isMounted = useIsMounted();
  const isAuthenticated = useIsAuthenticated();

  // Load data dari storage saat terautentikasi
  useEffect(() => {
    if (!isAuthenticated) return;
    let isCancelled = false;

    async function fetchData() {
      setIsLoading(true);
      try {
        const data = await getSuratList();
        if (!isCancelled) {
          setSuratList(data);
        }

        const currentYear = new Date().getFullYear();
        const nextNum = await getNextNomorUrut(currentYear);
        if (!isCancelled) {
          setNextNomorUrut(nextNum);
        }
      } catch (err) {
        console.error("Gagal memuat data:", err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      isCancelled = true;
    };
  }, [refreshTrigger, isAuthenticated]);

  const reloadData = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  // Handler: Buka form buat baru
  const handleOpenCreate = () => {
    setEditingSurat(null);
    setPrefillSlot(null);
    setActiveTab("create");
  };

  // Handler: Buka form dari slot nomor kosong
  const handleUseEmptySlot = (tanggalSurat: string, nomorUrut: number) => {
    setEditingSurat(null);
    setPrefillSlot({ tanggalSurat, nomorUrut });
    setActiveTab("create");
  };

  // Handler: Buka form edit
  const handleOpenEdit = (surat: SuratTugas) => {
    setEditingSurat(surat);
    setPrefillSlot(null);
    setActiveTab("create");
  };

  // Handler: Buka detail / cetak
  const handleView = (surat: SuratTugas) => {
    setSelectedSurat(surat);
    setActiveTab("detail");
  };

  // Handler: Generate / Buka SPD (otomatis mengunci nomor SPD jika baru dibuat)
  const handleOpenSpd = async (surat: SuratTugas) => {
    const { spdData, needsSave } = buildOrSyncSpdData(surat, suratList);

    if (needsSave) {
      try {
        const res = await saveSuratSpd(surat.id, spdData);
        const savedSurat = res.surat;
        setSelectedSurat(savedSurat);
        setActiveSpdData(savedSurat.spdData || spdData);
        setSpdMissingColumnWarning(Boolean(res.missingColumnWarning));
        setSuratList((prev) =>
          prev.map((s) => (s.id === savedSurat.id ? savedSurat : s))
        );
      } catch (err) {
        console.error("Gagal mengunci nomor SPD:", err);
        setSelectedSurat(surat);
        setActiveSpdData(spdData);
        setSpdMissingColumnWarning(false);
      }
    } else {
      setSelectedSurat(surat);
      setActiveSpdData(spdData);
      setSpdMissingColumnWarning(false);
    }

    setActiveTab("spd");
  };

  // Handler: Simpan pembaruan konfigurasi / nomor SPD
  const handleSaveSpd = async (spdData: SpdData) => {
    if (!selectedSurat) return;
    const res = await saveSuratSpd(selectedSurat.id, spdData);
    const savedSurat = res.surat;
    setSelectedSurat(savedSurat);
    setActiveSpdData(savedSurat.spdData || spdData);
    setSpdMissingColumnWarning(Boolean(res.missingColumnWarning));
    setSuratList((prev) =>
      prev.map((s) => (s.id === savedSurat.id ? savedSurat : s))
    );
  };

  // Handler: Download Excel
  const handleDownloadExcel = async (surat: SuratTugas) => {
    try {
      await exportSuratToExcel(surat);
    } catch (err) {
      console.error("Gagal download excel:", err);
      alert("Terjadi kesalahan saat mengekspor ke Excel");
    }
  };

  // Handler: Submit Form (Create / Update)
  const handleSubmitForm = async (payload: SuratTugasInput) => {
    setIsSubmitting(true);
    try {
      if (editingSurat) {
        const updated = await updateSurat(editingSurat.id, {
          ...payload,
          spdData: editingSurat.spdData,
        });
        setSelectedSurat(updated);
        alert("Surat tugas berhasil diperbarui!");
      } else {
        const created = await createSurat(payload);
        setSelectedSurat(created);
        alert("Surat tugas berhasil dibuat!");
      }
      reloadData();
      setPrefillSlot(null);
      setActiveTab("detail"); // langsung bawa user ke halaman preview cetak
    } catch (err) {
      console.error("Gagal menyimpan surat:", err);
      const message =
        err instanceof Error
          ? err.message
          : "Gagal menyimpan surat tugas. Silakan coba lagi.";
      alert(message);
      reloadData();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler: Konfirmasi Hapus
  const handleConfirmDelete = async () => {
    if (!deletingSurat) return;
    setIsDeleting(true);
    try {
      await deleteSurat(deletingSurat.id);
      reloadData();
      setDeletingSurat(null);
      if (selectedSurat?.id === deletingSurat.id) {
        setSelectedSurat(null);
        setActiveTab("list");
      }
    } catch (err) {
      console.error("Gagal menghapus:", err);
      alert("Gagal menghapus surat tugas.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogout = () => {
    clearAuthSession();
  };

  // Loading state saat memeriksa sesi PIN awal
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
        <p className="text-xs text-gray-500 font-medium">Memeriksa sesi akses...</p>
      </div>
    );
  }

  // Tampilkan form PIN jika belum terautentikasi
  if (!isAuthenticated) {
    return <PinLogin onSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        currentTab={activeTab}
        onTabChange={(tab) => {
          if (tab === "create") {
            handleOpenCreate();
          } else if (tab === "rekap") {
            setActiveTab("rekap");
          } else {
            setActiveTab("list");
          }
        }}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
            <p className="text-sm font-medium">Memuat data surat tugas...</p>
          </div>
        ) : (
          <>
            {activeTab === "list" && (
              <SuratTable
                suratList={suratList}
                onView={handleView}
                onEdit={handleOpenEdit}
                onDelete={(surat) => setDeletingSurat(surat)}
                onDownloadExcel={handleDownloadExcel}
                onCreateNew={handleOpenCreate}
                onUseEmptySlot={handleUseEmptySlot}
                onOpenSpd={handleOpenSpd}
              />
            )}

            {activeTab === "create" && (
              <div className="max-w-4xl mx-auto">
                <SuratForm
                  key={`${editingSurat?.id || "new"}-${prefillSlot?.tanggalSurat || ""}-${prefillSlot?.nomorUrut || ""}`}
                  initialData={editingSurat}
                  initialPreset={prefillSlot}
                  allSurat={suratList}
                  nextNomorUrut={nextNomorUrut}
                  onSubmit={handleSubmitForm}
                  onCancel={() => {
                    setPrefillSlot(null);
                    setActiveTab("list");
                  }}
                  isSubmitting={isSubmitting}
                />
              </div>
            )}

            {activeTab === "detail" && selectedSurat && (
              <SuratDetailView
                surat={selectedSurat}
                onBack={() => setActiveTab("list")}
                onEdit={handleOpenEdit}
                onOpenSpd={handleOpenSpd}
              />
            )}

            {activeTab === "spd" && selectedSurat && activeSpdData && (
              <SpdView
                key={`${selectedSurat.id}-${activeSpdData.items.length}`}
                surat={selectedSurat}
                allSurat={suratList}
                initialSpdData={activeSpdData}
                missingColumnWarning={spdMissingColumnWarning}
                onSaveSpd={handleSaveSpd}
                onBack={() => setActiveTab("list")}
                onViewSuratTugas={() => setActiveTab("detail")}
              />
            )}

            {activeTab === "rekap" && (
              <RekapView
                suratList={suratList}
                onOpenSpdBySuratId={(suratId) => {
                  const found = suratList.find((s) => s.id === suratId);
                  if (found) handleOpenSpd(found);
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Footer (Hidden on print) */}
      <footer className="bg-white border-t border-gray-200 py-4 text-center text-xs text-gray-500 print:hidden">
        UPT Puskesmas Bontomarannu &bull; Kabupaten Takalar &bull; Sistem Generator Surat Tugas Otomatis
      </footer>

      {/* Modal Hapus */}
      <DeleteModal
        isOpen={Boolean(deletingSurat)}
        onClose={() => setDeletingSurat(null)}
        onConfirm={handleConfirmDelete}
        suratNomor={deletingSurat?.nomorSurat || ""}
        isDeleting={isDeleting}
      />
    </div>
  );
}
