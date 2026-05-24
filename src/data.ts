/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Criteria, Alternative, ScaleCategory, User, SensScenario, HistoryItem } from "./types";

// User database accounts
export const USERS: User[] = [
  { username: "admin", name: "Admin Desa", role: "Administrator" },
  { username: "kades", name: "Kepala Desa", role: "Kepala Desa" },
];

// Initial criteria list
export const INITIAL_CRITERIAS: Criteria[] = [
  { code: "C1", name: "Kepadatan Penduduk", type: "Benefit", weight: 18.2 },
  { code: "C2", name: "Aksesibilitas Jalan", type: "Benefit", weight: 20.8 },
  { code: "C3", name: "Jarak Pemukiman", type: "Cost", weight: 20.4 },
  { code: "C4", name: "Ketersediaan Lahan", type: "Benefit", weight: 20.1 },
  { code: "C5", name: "Volume Sampah", type: "Benefit", weight: 20.4 },
];

// Initial Alternatives with values and simulated coordinates for grid map
export const INITIAL_ALTERNATIVES: Alternative[] = [
  {
    code: "A1",
    name: "Balai RW",
    scores: { C1: 5, C2: 3, C3: 5, C4: 3, C5: 4 },
    address: "Area Sentral RW 03 Purwosari",
    lat: 42,
    lng: 25,
    description: "Lokasi strategis di pusat aktivitas warga, namun ketersediaan ruang terbuka cukup terbatas.",
  },
  {
    code: "A2",
    name: "Balai Desa",
    scores: { C1: 5, C2: 5, C3: 5, C4: 2, C5: 5 },
    address: "Kawasan Kompleks Balai Desa Purwosari",
    lat: 58,
    lng: 48,
    description: "Aksesibilitas jalan utama desa sangat prima, volume sampah harian tinggi, menjadi pusat administrasi.",
  },
  {
    code: "A3",
    name: "Dekat Lapangan Jl Gn Slamet V",
    scores: { C1: 4, C2: 3, C3: 3, C4: 4, C5: 3 },
    address: "Jl. Gunung Slamet V, Purwosari",
    lat: 25,
    lng: 70,
    description: "Ketersediaan lahan relatif luas didukung lingkungan yang mempermudah pemilahan terpadu.",
  },
  {
    code: "A4",
    name: "Taman Air Mancur Adipura",
    scores: { C1: 4, C2: 4, C3: 4, C4: 3, C5: 3 },
    address: "Kawasan Ruang Terbuka Hijau Adipura",
    lat: 74,
    lng: 32,
    description: "Estetika baik dengan aksesibilitas yang baik, berjarak ideal dari pemukiman utama.",
  },
  {
    code: "A5",
    name: "Jl Djojo Soekarto",
    scores: { C1: 3, C2: 2, C3: 1, C4: 2, C5: 1 },
    address: "Jl. Djojo Soekarto, Dusun II",
    lat: 15,
    lng: 18,
    description: "Kawasan pinggiran desa dengan kepadatan rendah namun terjamin jaraknya aman untuk penimbunan transit.",
  },
];

// Criterion scale thresholds with descriptors
export const INITIAL_SCALES: ScaleCategory[] = [
  {
    id: "C1",
    name: "C1 Kepadatan Penduduk",
    items: [
      { id: "c1-1", score: 1, label: "Sangat Rendah", range: "< 100 jiwa/km²" },
      { id: "c1-2", score: 2, label: "Rendah", range: "100 - 249 jiwa/km²" },
      { id: "c1-3", score: 3, label: "Sedang", range: "250 - 499 jiwa/km²" },
      { id: "c1-4", score: 4, label: "Tinggi", range: "500 - 799 jiwa/km²" },
      { id: "c1-5", score: 5, label: "Sangat Tinggi", range: ">= 800 jiwa/km²" },
    ],
  },
  {
    id: "C2",
    name: "C2 Aksesibilitas Jalan",
    items: [
      { id: "c2-1", score: 1, label: "Sangat Sulit", range: "Hanya jalan setapak sempit" },
      { id: "c2-2", score: 2, label: "Sulit", range: "Jalan berbatu kecil, roda dua" },
      { id: "c2-3", score: 3, label: "Cukup", range: "Jalan aspal rusak, sedang" },
      { id: "c2-4", score: 4, label: "Mudah", range: "Jalan beton, muat truk mini" },
      { id: "c2-5", score: 5, label: "Sangat Mudah", range: "Ujung jalan utama, muat truk besar besar" },
    ],
  },
  {
    id: "C3",
    name: "C3 Jarak Pemukiman (Cost)",
    items: [
      { id: "c3-1", score: 1, label: "Sangat Dekat", range: "0 - 50 meter" },
      { id: "c3-2", score: 2, label: "Dekat", range: "51 - 150 meter" },
      { id: "c3-3", score: 3, label: "Sedang", range: "151 - 300 meter" },
      { id: "c3-4", score: 4, label: "Jauh", range: "301 - 500 meter" },
      { id: "c3-5", score: 5, label: "Sangat Jauh", range: "> 500 meter" },
    ],
  },
  {
    id: "C4",
    name: "C4 Ketersediaan Lahan",
    items: [
      { id: "c4-1", score: 1, label: "Sangat Kurang", range: "< 25 m²" },
      { id: "c4-2", score: 2, label: "Kurang", range: "25 - 49 m²" },
      { id: "c4-3", score: 3, label: "Cukup", range: "50 - 99 m²" },
      { id: "c4-4", score: 4, label: "Luas", range: "100 - 150 m²" },
      { id: "c4-5", score: 5, label: "Sangat Luas", range: "> 150 m²" },
    ],
  },
  {
    id: "C5",
    name: "C5 Volume Sampah Desa",
    items: [
      { id: "c5-1", score: 1, label: "Sangat Rendah", range: "< 50 kg/hari" },
      { id: "c5-2", score: 2, label: "Rendah", range: "50 - 99 kg/hari" },
      { id: "c5-3", score: 3, label: "Sedang", range: "100 - 199 kg/hari" },
      { id: "c5-4", score: 4, label: "Tinggi", range: "200 - 399 kg/hari" },
      { id: "c5-5", score: 5, label: "Sangat Tinggi", range: ">= 400 kg/hari" },
    ],
  },
];

// Sensitivity Analysis scenarios
export const SENSITIVITY_SCENARIOS: SensScenario[] = [
  {
    code: "sc_akses",
    name: "Akses Jalan Dominan (+10%)",
    description: "Pemerintah memprioritaskan kelancaran transportasi pengangkutan dengan menaikkan fokus akses jalan.",
    adjustments: { C2: 10 },
  },
  {
    code: "sc_lahan",
    name: "Ketersediaan Lahan (+20%)",
    description: "Mengevaluasi jika ketersediaan tempat pemilahan berkapasitas ekstra besar menjadi pertimbangan mutlak.",
    adjustments: { C4: 20 },
  },
  {
    code: "sc_volume",
    name: "Volume Sampah (+15%)",
    description: "Menghadapi musim puncak liburan desa atau kenaikan laju konsumsi sampah pemukiman.",
    adjustments: { C5: 15 },
  },
];

// Initial running logs for criteria adjustments
export const INITIAL_HISTORY: HistoryItem[] = [
  {
    id: "hist-01",
    date: "Mei 2026",
    scenarioName: "Skenario Default Desa",
    bestLocation: "A2 - Balai Desa",
    weightsSummary: "C1: 18.2%, C2: 20.8%, C3: 20.4%, C4: 20.1%, C5: 20.4%",
  },
  {
    id: "hist-02",
    date: "Juni 2026",
    scenarioName: "Kawasan Lahan Dominan",
    bestLocation: "A3 - Dekat Lapangan Jl Gn Slamet V",
    weightsSummary: "C1: 10.0%, C2: 15.0%, C3: 15.0%, C4: 45.0%, C5: 15.0%",
  },
  {
    id: "hist-03",
    date: "Juli 2026",
    scenarioName: "Akses Jalan Utama Dominan",
    bestLocation: "A2 - Balai Desa",
    weightsSummary: "C1: 12.0%, C2: 48.0%, C3: 15.0%, C4: 10.0%, C5: 15.0%",
  },
];

/**
 * ============================================================================
 * RANCANGAN DATABASE SCHEMA (UNTUK KEBUTUHAN BACKEND NANTI)
 * ============================================================================
 * 
 * users:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - username VARCHAR(50) UNIQUE NOT NULL
 *   - password_hash VARCHAR(255) NOT NULL
 *   - name VARCHAR(100) NOT NULL
 *   - role VARCHAR(50) NOT NULL
 *   - created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 * 
 * kriteria:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - kode VARCHAR(10) UNIQUE NOT NULL (e.g. 'C1')
 *   - nama VARCHAR(100) NOT NULL
 *   - tipe ENUM('Benefit', 'Cost') NOT NULL
 *   - bobot DECIMAL(5, 2) NOT NULL
 *   - created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 *   - updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
 * 
 * skala_kriteria:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - kriteria_id INT NOT NULL
 *   - nilai INT NOT NULL
 *   - label VARCHAR(255) NOT NULL
 *   - rentang VARCHAR(100) NOT NULL
 *   - FOREIGN KEY (kriteria_id) REFERENCES kriteria(id) ON DELETE CASCADE
 * 
 * alternatif:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - kode VARCHAR(10) UNIQUE NOT NULL (e.g. 'A1')
 *   - nama_lokasi VARCHAR(100) NOT NULL
 *   - alamat TEXT NOT NULL
 *   - latitude DECIMAL(10, 8),
 *   - longitude DECIMAL(11, 8),
 *   - created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 * 
 * nilai_alternatif:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - alternatif_id INT NOT NULL
 *   - kriteria_id INT NOT NULL
 *   - nilai INT NOT NULL
 *   - FOREIGN KEY (alternatif_id) REFERENCES alternatif(id) ON DELETE CASCADE,
 *   - FOREIGN KEY (kriteria_id) REFERENCES kriteria(id) ON DELETE CASCADE,
 *   - UNIQUE KEY (alternatif_id, kriteria_id)
 * 
 * hasil_penilaian:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - nama_penilaian VARCHAR(100) NOT NULL
 *   - user_id INT NOT NULL
 *   - tanggal DATE NOT NULL
 *   - ranking_json JSON NOT NULL,
 *   - created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 * 
 * riwayat_penilaian:
 *   - id INT AUTO_INCREMENT PRIMARY KEY
 *   - hasil_penilaian_id INT NOT NULL
 *   - keterangan TEXT NOT NULL,
 *   - created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 */

// FUTURE IMPLEMENTATION BACKEND API PLACEHOLDERS Wrapper Flow
export const api = {
  getKriteria: async (): Promise<Criteria[]> => {
    // Di masa depan diganti dengan: return fetch('/api/kriteria').then(r => r.json());
    return INITIAL_CRITERIAS;
  },
  getAlternatif: async (): Promise<Alternative[]> => {
    // Di masa depan diganti dengan: return fetch('/api/alternatif').then(r => r.json());
    return INITIAL_ALTERNATIVES;
  },
  updateBobot: async (code: string, newWeight: number): Promise<boolean> => {
    // Di masa depan: return fetch('/api/kriteria/' + code, { method: 'POST', body: JSON.stringify({weight: newWeight}) }).then(r => r.ok);
    console.log(`API simulation: updated weight for ${code} to ${newWeight}`);
    return true;
  },
  updateNilaiAlternatif: async (altCode: string, critCode: string, newValue: number): Promise<boolean> => {
    // Di masa depan: return fetch(`/api/alternatif-nilai`, { method: 'POST', body: JSON.stringify({alternative: altCode, criteria: critCode, value: newValue}) });
    console.log(`API simulation: updated alternative index ${altCode} -> ${critCode} to value ${newValue}`);
    return true;
  },
  saveRiwayat: async (item: Omit<HistoryItem, "id">): Promise<HistoryItem> => {
    const id = "hist-" + Date.now();
    return { id, ...item };
  },
  loginUser: async (username: string, pass: string): Promise<User | null> => {
    // Simulator login server-side tanpa mengekspos hash di client-side secara mentah
    const found = USERS.find(u => u.username === username);
    if (!found) return null;
    
    // Perbandingan sederhana, di backend sesungguhnya disandikan dengan bcrypt
    const validMap: Record<string, string> = {
      admin: "admin12345",
      kades: "kades12345"
    };

    if (validMap[username] === pass) {
      return { username: found.username, name: found.name, role: found.role };
    }
    return null;
  }
};
