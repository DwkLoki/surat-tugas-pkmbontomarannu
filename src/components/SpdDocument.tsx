"use client";

import React from "react";
import Image from "next/image";
import { Pegawai, SpdData, SpdPegawaiItem, SuratTugas } from "@/types/surat";
import { formatTanggalIndo } from "@/lib/utils";
import {
  SPD_INSTANSI_NAME,
  SPD_PERHATIAN_TEXT,
  SPD_TELAH_DIPERIKSA_TEXT,
  SPD_TEMPAT_DIKELUARKAN,
  getSpdDateRange,
  getSpdRoutePairs,
  toRomanNumeral,
} from "@/lib/spd-utils";

interface SpdDocumentProps {
  surat: SuratTugas;
  spdData: SpdData;
  petugas: Pegawai;
  item: SpdPegawaiItem;
  employeeIndex: number;
  totalEmployees: number;
}

const SHEET_CLASS =
  "bg-white text-black font-sans p-6 sm:p-10 md:p-10 w-[215mm] max-w-full min-w-[680px] md:min-w-0 md:max-w-[215mm] min-h-[330mm] mx-auto shadow-lg print:shadow-none print:p-0 print:m-0 print:max-w-none print:min-w-0 print:min-h-0 print:w-full";

export function SpdDocument({
  surat,
  spdData,
  petugas,
  item,
  employeeIndex,
  totalEmployees,
}: SpdDocumentProps) {
  const pejabat = spdData.pejabatMemerintahkan || surat.pejabatPenandatangan;
  const { tanggalBerangkat, tanggalKembali } = getSpdDateRange(
    surat.tanggalPerjalanan
  );
  const routes = getSpdRoutePairs(surat.tempatTujuan, surat.tanggalPerjalanan);
  const nipText = petugas.nip && petugas.nip !== "-" ? petugas.nip : "-";
  const isLastEmployee = employeeIndex === totalEmployees - 1;

  const firstDestination = routes[0]?.tujuan || "-";
  const firstDate = routes[0]?.tanggal || tanggalBerangkat;

  // Sesuaikan tinggi ruang TTD di Halaman 2 jika jumlah tujuan banyak agar muat 1 lembar F4
  const isCompactPageTwo = routes.length >= 4;
  const sigSpacerClass = isCompactPageTwo ? "h-8" : "h-12";

  return (
    <div className="space-y-4 print:space-y-0">
      {/* Label Pembatas di Layar (Tersembunyi Saat Print) */}
      <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 print:hidden">
        <span>
          SPD {employeeIndex + 1} dari {totalEmployees} &bull; {petugas.nama}
        </span>
        <span className="font-mono text-emerald-700">{item.nomorSpd}</span>
      </div>

      {/* ================= HALAMAN 1 SPD ================= */}
      <div className={`${SHEET_CLASS} text-[10pt] leading-snug print:break-after-page`}>
        {/* KOP SURAT */}
        <div className="relative border-b-[3px] border-black pb-2 mb-3">
          <div className="flex items-center justify-between">
            <div className="w-16 h-20 relative shrink-0">
              <Image
                src="/logo-takalar.png"
                alt="Logo Takalar"
                fill
                sizes="64px"
                className="object-contain"
                priority
              />
            </div>
            <div className="flex-1 text-center px-3">
              <h3 className="text-[12pt] font-bold uppercase tracking-wide leading-tight">
                Pemerintah Kabupaten Takalar
              </h3>
              <h2 className="text-[13pt] font-extrabold uppercase tracking-wide leading-tight">
                Dinas Kesehatan
              </h2>
              <h1 className="text-[15pt] font-black uppercase tracking-wider leading-tight">
                UPT Puskesmas Bontomarannu
              </h1>
              <p className="text-[8pt] italic text-gray-800 leading-tight mt-0.5">
                Barua, Desa Bontomarannu, Kec. Galesong Selatan, Kab. Takalar, Email : pkmbontomarannu12@gmail.com
              </p>
            </div>
            <div className="w-16 shrink-0" />
          </div>
          <div className="border-b border-black mt-1" />
        </div>

        {/* META KANAN ATAS: Lembar ke, Kode No., Nomor */}
        <div className="flex justify-end mb-3">
          <table className="text-[10pt] w-[52%]">
            <tbody>
              <tr>
                <td className="w-28 py-0.5">Lembar ke</td>
                <td className="w-4 text-center">:</td>
                <td className="py-0.5">{spdData.lembarKe || "-"}</td>
              </tr>
              <tr>
                <td className="py-0.5">Kode No.</td>
                <td className="text-center">:</td>
                <td className="py-0.5">{spdData.kodeNo || "-"}</td>
              </tr>
              <tr>
                <td className="py-0.5">Nomor</td>
                <td className="text-center">:</td>
                <td className="py-0.5 font-medium">{item.nomorSpd}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* JUDUL & TABEL UTAMA BARIS 1 - 10 */}
        <table className="w-full border-collapse border border-black text-[10pt]">
          <thead>
            <tr>
              <th
                colSpan={4}
                className="border border-black py-1.5 px-2 text-center font-bold uppercase text-[11pt] tracking-wide"
              >
                SURAT PERJALANAN DINAS (SPD)
              </th>
            </tr>
          </thead>
          <tbody>
            {/* Baris 1 */}
            <tr>
              <td className="border border-black px-2 py-1.5 w-8 text-center align-top">
                1
              </td>
              <td className="border border-black px-2.5 py-1.5 w-[38%] align-top">
                Pejabat Berwenang yang memerintahkan
              </td>
              <td className="border border-black px-1.5 py-1.5 w-5 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                {pejabat.jabatan}
              </td>
            </tr>

            {/* Baris 2 */}
            <tr>
              <td className="border border-black px-2 py-1.5 text-center align-top">
                2
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                Nama / NIP Pegawai yang melaksanakan Perjalanan Dinas
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                <div className="font-semibold">{petugas.nama}</div>
                <div>{nipText}</div>
              </td>
            </tr>

            {/* Baris 3 */}
            <tr>
              <td className="border border-black px-2 py-1 text-center align-top" rowSpan={3}>
                3
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                a. Pangkat dan Golongan
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {petugas.pangkatGol || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                b. Jabatan/Instansi
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {petugas.jabatan || "-"}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                c. Tingkat Biaya Perjalanan Dinas
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {spdData.tingkatBiaya || "-"}
              </td>
            </tr>

            {/* Baris 4 */}
            <tr>
              <td className="border border-black px-2 py-1.5 text-center align-top">
                4
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                Maksud Perjalanan Dinas
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                {surat.maksudPerjalanan}
              </td>
            </tr>

            {/* Baris 5 */}
            <tr>
              <td className="border border-black px-2 py-1.5 text-center align-top">
                5
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                Alat Angkutan yang dipergunakan
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                {spdData.alatAngkutan || "-"}
              </td>
            </tr>

            {/* Baris 6 */}
            <tr>
              <td className="border border-black px-2 py-1 text-center align-top" rowSpan={2}>
                6
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                a. Tempat Berangkat
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {SPD_INSTANSI_NAME}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                b. Tempat Tujuan
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {(surat.tempatTujuan || []).join(", ")}
              </td>
            </tr>

            {/* Baris 7 */}
            <tr>
              <td className="border border-black px-2 py-1 text-center align-top" rowSpan={3}>
                7
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                a. Lamanya Perjalanan Dinas
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {surat.lamanya}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                b. Tanggal Berangkat
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {formatTanggalIndo(tanggalBerangkat)}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                c. Tanggal harus kembali/tiba
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {formatTanggalIndo(tanggalKembali)}
              </td>
            </tr>

            {/* Baris 8 */}
            <tr>
              <td className="border border-black px-2 py-1.5 text-center align-top">
                8
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                Pengikut :
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1.5 align-top">
                {spdData.pengikut || "-"}
              </td>
            </tr>

            {/* Baris 9 */}
            <tr>
              <td className="border border-black px-2 py-1 text-center align-top" rowSpan={3}>
                9
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                Pembebanan Anggaran
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top" />
              <td className="border border-black px-2.5 py-1 align-top" />
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                a. Instansi
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {SPD_INSTANSI_NAME}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1 align-top">
                b. Akun
              </td>
              <td className="border border-black px-1.5 py-1 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-1 align-top">
                {spdData.akunAnggaran || "-"}
              </td>
            </tr>

            {/* Baris 10: Keterangan lain-lain dengan ruang kosong 2-3 baris */}
            <tr>
              <td className="border border-black px-2 py-2 text-center align-top">
                10
              </td>
              <td className="border border-black px-2.5 py-2 align-top">
                Keterangan lain-lain
              </td>
              <td className="border border-black px-1.5 py-2 text-center align-top">
                :
              </td>
              <td className="border border-black px-2.5 py-2 align-top">
                <div className="min-h-[3.5rem] whitespace-pre-line">
                  {spdData.keteranganLain || "-"}
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* TANDA TANGAN HALAMAN 1 */}
        <div className="mt-6 flex justify-end">
          <div className="w-[48%] text-[10pt]">
            <table className="w-full mb-3">
              <tbody>
                <tr>
                  <td className="w-28 py-0.5">Dikeluarkan di</td>
                  <td className="w-4 text-center">:</td>
                  <td className="py-0.5">{SPD_TEMPAT_DIKELUARKAN}</td>
                </tr>
                <tr>
                  <td className="py-0.5">Pada tanggal</td>
                  <td className="text-center">:</td>
                  <td className="py-0.5">
                    {formatTanggalIndo(surat.tanggalSurat)}
                  </td>
                </tr>
              </tbody>
            </table>

            <p>{pejabat.jabatan}</p>
            <div className="h-20" />
            <p className="font-bold underline uppercase">{pejabat.nama}</p>
            <p className="text-[9.5pt]">NIP: {pejabat.nip}</p>
          </div>
        </div>
      </div>

      {/* ================= HALAMAN 2 SPD ================= */}
      <div
        className={`${SHEET_CLASS} text-[9.5pt] leading-snug ${
          isLastEmployee ? "" : "print:break-after-page"
        }`}
      >
        <table className="w-full border-collapse border border-black table-fixed">
          <tbody>
            {/* POIN I (Kiri kosong, Kanan Berangkat dari Puskesmas -> Tujuan 1) */}
            <tr>
              <td className="border border-black w-1/2 p-2 align-top" />
              <td className="border border-black w-1/2 p-2 align-top">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="w-28 align-top">I. Berangkat dari</td>
                      <td className="w-3 text-center align-top">:</td>
                      <td className="align-top">{SPD_INSTANSI_NAME}</td>
                    </tr>
                    <tr>
                      <td colSpan={3}>(Tempat Kedudukan)</td>
                    </tr>
                    <tr>
                      <td className="align-top">Ke</td>
                      <td className="text-center align-top">:</td>
                      <td className="align-top">{firstDestination}</td>
                    </tr>
                    <tr>
                      <td className="align-top">Pada Tanggal</td>
                      <td className="text-center align-top">:</td>
                      <td className="align-top">
                        {formatTanggalIndo(firstDate)}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p className="mt-1">{pejabat.jabatan}</p>
                <div className={sigSpacerClass} />
                <p className="font-bold underline uppercase">{pejabat.nama}</p>
                <p>NIP : {pejabat.nip}</p>
              </td>
            </tr>

            {/* POIN II .. N+1 (Destinasi Bolak-Balik Puskesmas <-> Desa) */}
            {routes.map((route, idx) => {
              const roman = toRomanNumeral(idx + 2);
              const tglIndo = formatTanggalIndo(route.tanggal);
              return (
                <tr key={`${route.tujuan}-${idx}`}>
                  {/* Kiri: Tiba di Desa */}
                  <td className="border border-black p-2 align-top">
                    <div className="flex">
                      <span className="w-7 shrink-0">{roman}.</span>
                      <div className="flex-1">
                        <table className="w-full">
                          <tbody>
                            <tr>
                              <td className="w-24 align-top">Tiba di</td>
                              <td className="w-3 text-center align-top">:</td>
                              <td className="align-top">{route.tujuan}</td>
                            </tr>
                            <tr>
                              <td className="align-top">Pada tanggal</td>
                              <td className="text-center align-top">:</td>
                              <td className="align-top">{tglIndo}</td>
                            </tr>
                          </tbody>
                        </table>
                        <div className={sigSpacerClass} />
                        <p className="tracking-widest">
                          .........................................
                        </p>
                        <p>NIP</p>
                      </div>
                    </div>
                  </td>

                  {/* Kanan: Berangkat dari Desa -> Ke Puskesmas */}
                  <td className="border border-black p-2 align-top">
                    <table className="w-full">
                      <tbody>
                        <tr>
                          <td className="w-28 align-top">Berangkat dari</td>
                          <td className="w-3 text-center align-top">:</td>
                          <td className="align-top">{route.tujuan}</td>
                        </tr>
                        <tr>
                          <td className="align-top">Ke</td>
                          <td className="text-center align-top">:</td>
                          <td className="align-top">{SPD_INSTANSI_NAME}</td>
                        </tr>
                        <tr>
                          <td className="align-top">Pada Tanggal</td>
                          <td className="text-center align-top">:</td>
                          <td className="align-top">{tglIndo}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className={isCompactPageTwo ? "h-5" : "h-8"} />
                    <p className="tracking-widest">
                      .........................................
                    </p>
                    <p>NIP</p>
                  </td>
                </tr>
              );
            })}

            {/* POIN N+2 (Tiba kembali di Puskesmas + Telah diperiksa) */}
            <tr>
              <td className="border border-black p-2 align-top">
                <div className="flex">
                  <span className="w-7 shrink-0">
                    {toRomanNumeral(routes.length + 2)}.
                  </span>
                  <div className="flex-1">
                    <table className="w-full">
                      <tbody>
                        <tr>
                          <td className="w-24 align-top">Tiba di</td>
                          <td className="w-3 text-center align-top">:</td>
                          <td className="align-top">{SPD_INSTANSI_NAME}</td>
                        </tr>
                        <tr>
                          <td colSpan={3}>(Tempat Kedudukan)</td>
                        </tr>
                        <tr>
                          <td className="align-top">Pada Tanggal</td>
                          <td className="text-center align-top">:</td>
                          <td className="align-top">
                            {formatTanggalIndo(tanggalKembali)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="mt-1">{pejabat.jabatan}</p>
                    <div className={sigSpacerClass} />
                    <p className="font-bold underline uppercase">
                      {pejabat.nama}
                    </p>
                    <p>NIP : {pejabat.nip}</p>
                  </div>
                </div>
              </td>
              <td className="border border-black p-2 align-top text-justify">
                {SPD_TELAH_DIPERIKSA_TEXT}
              </td>
            </tr>

            {/* POIN N+3 (Catatan Lain-lain: kosong, space 2 baris) */}
            <tr>
              <td colSpan={2} className="border border-black p-2 align-top">
                <div className="flex min-h-[2.75rem]">
                  <span className="w-7 shrink-0">
                    {toRomanNumeral(routes.length + 3)}.
                  </span>
                  <span>Catatan Lain-lain :</span>
                </div>
              </td>
            </tr>

            {/* POIN N+4 (PERHATIAN) */}
            <tr>
              <td colSpan={2} className="border border-black p-2 align-top">
                <div className="flex">
                  <span className="w-7 shrink-0">
                    {toRomanNumeral(routes.length + 4)}.
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold">PERHATIAN :</p>
                    <p className="text-justify mt-0.5">{SPD_PERHATIAN_TEXT}</p>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* TANDA TANGAN PENUTUP HALAMAN 2 */}
        <div className="mt-4 flex justify-end">
          <div className="w-1/2 pl-2 text-[9.5pt]">
            <p>{pejabat.jabatan}</p>
            <div className="h-16" />
            <p className="font-bold underline uppercase">{pejabat.nama}</p>
            <p>NIP : {pejabat.nip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
