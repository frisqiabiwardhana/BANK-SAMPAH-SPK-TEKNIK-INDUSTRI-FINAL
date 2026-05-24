/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect, FormEvent } from "react";
import {
  Building,
  ShieldCheck,
  User as UserIcon,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon,
  MapPin,
  Sliders,
  BarChart3,
  Info,
  SlidersHorizontal,
  ClipboardList,
  TrendingUp,
  History as HistoryIcon,
  Download,
  AlertTriangle,
  CheckCircle2,
  Printer,
  FileSpreadsheet,
  FileText,
  ChevronRight,
  Sparkles,
  RefreshCcw,
  FileCheck2,
  Activity,
  Check,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  HelpCircle,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
} from "recharts";

import { motion, AnimatePresence } from "motion/react";

import { Criteria, Alternative, AlternativeResult, ScaleItem, ScaleCategory, Toast, HistoryItem, User } from "./types";
import { INITIAL_CRITERIAS, INITIAL_ALTERNATIVES, INITIAL_SCALES, SENSITIVITY_SCENARIOS, INITIAL_HISTORY, api } from "./data";

export default function App() {
  // Theme state
  const [isNightMode, setIsNightMode] = useState<boolean>(true);

  // Auth states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginUsername, setLoginUsername] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loginLoading, setLoginLoading] = useState<boolean>(false);

  // App Layout States
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  // Dynamic Data States (Live loaded inside code React state)
  const [criterias, setCriterias] = useState<Criteria[]>(INITIAL_CRITERIAS);
  const [alternatives, setAlternatives] = useState<Alternative[]>(INITIAL_ALTERNATIVES);
  const [scales, setScales] = useState<ScaleCategory[]>(INITIAL_SCALES);
  const [histories, setHistories] = useState<HistoryItem[]>(INITIAL_HISTORY);

  // Search in Topbar
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Toast State Stack
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Detailed modal content state
  const [selectedAltModal, setSelectedAltModal] = useState<AlternativeResult | null>(null);

  // Edit Value State
  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [editFormScores, setEditFormScores] = useState<Record<string, number>>({});

  // Stepper state in "Detail Perhitungan"
  const [calcStep, setCalcStep] = useState<number>(0);

  // Add scale helper state
  const [editingScaleCriteriaId, setEditingScaleCriteriaId] = useState<string | null>(null);
  const [newScaleLabel, setNewScaleLabel] = useState<string>("");
  const [newScaleRange, setNewScaleRange] = useState<string>("");
  const [newScaleScore, setNewScaleScore] = useState<number>(3);

  // Notification dropdown simulator
  const [showNotificationDropdown, setShowNotificationDropdown] = useState<boolean>(false);

  // Trigger custom toast alert
  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 7);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto remove after 4.5 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Login handler
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword.trim()) {
      showToast("Username dan password wajib diisi", "error");
      return;
    }

    setLoginLoading(true);
    // Simulate minor lag for premium system authenticating loader
    setTimeout(async () => {
      const user = await api.loginUser(loginUsername, loginPassword);
      setLoginLoading(false);
      if (user) {
        setIsAuthenticated(true);
        setCurrentUser(user);
        showToast(`Login berhasil! Selamat datang kembali, ${user.name}`, "success");
      } else {
        showToast("Username atau password salah", "error");
      }
    }, 600);
  };

  // Logout handler
  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setLoginUsername("");
    setLoginPassword("");
    showToast("Berhasil logout dari sistem", "info");
  };

  // SMART Real-time calculation engine wrapper
  const dynamicResults: AlternativeResult[] = useMemo(() => {
    // 1. Find min and max for each criteria over all alternatives
    const minMaxMap: Record<string, { min: number; max: number }> = {};
    criterias.forEach((crit) => {
      const vals = alternatives.map((alt) => alt.scores[crit.code] ?? 0);
      minMaxMap[crit.code] = {
        min: Math.min(...vals, 1), // ensure min doesn't drop below 0 if not exist
        max: Math.max(...vals, 1),
      };
    });

    const totalWeight = criterias.reduce((s, c) => s + c.weight, 0);

    // 2. Map alternatives with calculated utilities and score
    const processed = alternatives.map((alt) => {
      const utilities: Record<string, number> = {};
      let totalScore = 0;

      criterias.forEach((crit) => {
        const val = alt.scores[crit.code] ?? 0;
        const { min, max } = minMaxMap[crit.code];

        let utility = 1;
        if (max !== min) {
          if (crit.type === "Benefit") {
            utility = (val - min) / (max - min);
          } else {
            // Cost criteria
            utility = (max - val) / (max - min);
          }
        } else {
          utility = 1.0;
        }

        utilities[crit.code] = utility;

        // Apply normalized weight values
        const normalisedWeight = totalWeight > 0 ? crit.weight / totalWeight : 0;
        totalScore += utility * normalisedWeight;
      });

      return {
        ...alt,
        utilities,
        totalScore: Number(totalScore.toFixed(4)),
      } as AlternativeResult;
    });

    // 3. Sort by score descending and assign ranks
    return processed
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((alt, idx) => ({
        ...alt,
        rank: idx + 1,
      }));
  }, [criterias, alternatives]);

  // Current highest recommendation
  const bestAlternative = useMemo(() => {
    return dynamicResults.find((r) => r.rank === 1) || null;
  }, [dynamicResults]);

  // Handle Preset Weight Adjustments in "Simulasi SMART" page
  const applyPreset = (presetType: "default" | "akses" | "lahan" | "volume" | "reset") => {
    let updated = [...criterias];
    switch (presetType) {
      case "default":
        updated = [
          { code: "C1", name: "Kepadatan Penduduk", type: "Benefit", weight: 18.2 },
          { code: "C2", name: "Aksesibilitas Jalan", type: "Benefit", weight: 20.8 },
          { code: "C3", name: "Jarak Pemukiman", type: "Cost", weight: 20.4 },
          { code: "C4", name: "Ketersediaan Lahan", type: "Benefit", weight: 20.1 },
          { code: "C5", name: "Volume Sampah", type: "Benefit", weight: 20.4 },
        ];
        showToast("Preset Default berhasil dimuat", "success");
        break;
      case "akses":
        updated = [
          { code: "C1", name: "Kepadatan Penduduk", type: "Benefit", weight: 10.0 },
          { code: "C2", name: "Aksesibilitas Jalan", type: "Benefit", weight: 55.0 },
          { code: "C3", name: "Jarak Pemukiman", type: "Cost", weight: 15.0 },
          { code: "C4", name: "Ketersediaan Lahan", type: "Benefit", weight: 10.0 },
          { code: "C5", name: "Volume Sampah", type: "Benefit", weight: 10.0 },
        ];
        showToast("Skenario Akses Jalan Dominan diaktifkan", "success");
        break;
      case "lahan":
        updated = [
          { code: "C1", name: "Kepadatan Penduduk", type: "Benefit", weight: 10.0 },
          { code: "C2", name: "Aksesibilitas Jalan", type: "Benefit", weight: 15.0 },
          { code: "C3", name: "Jarak Pemukiman", type: "Cost", weight: 10.0 },
          { code: "C4", name: "Ketersediaan Lahan", type: "Benefit", weight: 50.0 },
          { code: "C5", name: "Volume Sampah", type: "Benefit", weight: 15.0 },
        ];
        showToast("Skenario Lahan Dominan diaktifkan", "success");
        break;
      case "volume":
        updated = [
          { code: "C1", name: "Kepadatan Penduduk", type: "Benefit", weight: 12.0 },
          { code: "C2", name: "Aksesibilitas Jalan", type: "Benefit", weight: 13.0 },
          { code: "C3", name: "Jarak Pemukiman", type: "Cost", weight: 15.0 },
          { code: "C4", name: "Ketersediaan Lahan", type: "Benefit", weight: 10.0 },
          { code: "C5", name: "Volume Sampah", type: "Benefit", weight: 50.0 },
        ];
        showToast("Skenario Volume Sampah Dominan diaktifkan", "success");
        break;
      case "reset":
        updated = criterias.map((c) => ({ ...c, weight: 20.0 }));
        showToast("Bobot disamakan rata (20% per kriteria)", "info");
        break;
      default:
        break;
    }
    setCriterias(updated);
  };

  // Math helper for weight sliders
  const handleWeightChange = (code: string, val: number) => {
    setCriterias((prev) =>
      prev.map((c) => (c.code === code ? { ...c, weight: Math.round(val * 10) / 10 } : c))
    );
  };

  const totalCriteriaWeight = useMemo(() => {
    return Number(criterias.reduce((sum, c) => sum + c.weight, 0).toFixed(1));
  }, [criterias]);

  // Autonormalisation button click
  const handleNormalizeWeights = () => {
    const sum = criterias.reduce((total, c) => total + c.weight, 0);
    if (sum === 0) {
      showToast("Gagal melakukan normalisasi. Total bobot tidak boleh nol", "error");
      return;
    }
    const normalized = criterias.map((c) => ({
      ...c,
      weight: Number(((c.weight / sum) * 100).toFixed(1)),
    }));
    setCriterias(normalized);
    showToast("Bobot berhasil dinormalisasi merata ke total 100%", "success");
  };

  const handleResetWeights = () => {
    setCriterias(INITIAL_CRITERIAS);
    showToast("Seluruh bobot direset ke konfigurasi awal", "info");
  };

  const handleSaveWeights = () => {
    // Save state simulating real API database trigger
    criterias.forEach((c) => api.updateBobot(c.code, c.weight));
    showToast("Seluruh konfigurasi bobot berhasil disimpan ke database", "success");
    
    // Auto store to history simulation
    const sumStr = criterias.map((c) => `${c.code}: ${c.weight}%`).join(", ");
    const newItem: HistoryItem = {
      id: "hist-" + Date.now().toString(),
      date: "Mei 2026",
      scenarioName: "Bobot Kustom Terarsip",
      bestLocation: bestAlternative ? `${bestAlternative.code} - ${bestAlternative.name}` : "N/A",
      weightsSummary: sumStr,
    };
    setHistories((prev) => [newItem, ...prev]);
  };

  // Edit alternative scores pop-up
  const openEditAlternative = (alt: Alternative) => {
    setEditingAltId(alt.code);
    setEditFormScores(alt.scores);
  };

  const saveAlternativeScores = (altCode: string) => {
    setAlternatives((prev) =>
      prev.map((alt) => (alt.code === altCode ? { ...alt, scores: { ...editFormScores } } : alt))
    );
    setEditingAltId(null);
    showToast(`Matriks nilai alternatif ${altCode} berhasil diperbarui secara realtime!`, "success");
  };

  // Accordion or scales management helpers
  const handleAddScale = (critCode: string) => {
    if (!newScaleLabel.trim() || !newScaleRange.trim()) {
      showToast("Label dan rentang nilai skala wajib diisi", "error");
      return;
    }
    setScales((prev) =>
      prev.map((cat) => {
        if (cat.id === critCode) {
          const newItem: ScaleItem = {
            id: `scale-${critCode}-${Date.now()}`,
            score: newScaleScore,
            label: newScaleLabel,
            range: newScaleRange,
          };
          return {
            ...cat,
            items: [...cat.items, newItem].sort((a, b) => a.score - b.score),
          };
        }
        return cat;
      })
    );
    setNewScaleLabel("");
    setNewScaleRange("");
    setNewScaleScore(3);
    setEditingScaleCriteriaId(null);
    showToast("Rentang skala kriteria berhasil ditambahkan", "success");
  };

  const handleDeleteScale = (critCode: string, itemId: string) => {
    setScales((prev) =>
      prev.map((cat) => {
        if (cat.id === critCode) {
          return {
            ...cat,
            items: cat.items.filter((item) => item.id !== itemId),
          };
        }
        return cat;
      })
    );
    showToast("Rentang skala kriteria berhasil dihapus", "info");
  };

  const handleUseHistory = (hist: HistoryItem) => {
    showToast(`Menerapkan data dari: ${hist.scenarioName}`, "success");
    // Parse weight strings to set back criteria
    // Pattern: C1: 18.2%, C2: 20.8%...
    const parts = hist.weightsSummary.split(", ");
    const updatedCriterias = criterias.map((c) => {
      const part = parts.find((p) => p.startsWith(c.code));
      if (part) {
        const valStr = part.split(": ")[1].replace("%", "");
        return { ...c, weight: parseFloat(valStr) || 20.0 };
      }
      return c;
    });
    setCriterias(updatedCriterias);
    setActiveTab("simulasi");
  };

  const handleDeleteHistory = (id: string) => {
    setHistories((prev) => prev.filter((h) => h.id !== id));
    showToast("Riwayat penilaian terhapus", "info");
  };

  // Dynamic style mappings for UI standard Day vs Night Mode
  const theme = {
    bg: isNightMode
      ? "bg-gradient-to-br from-[#0c1424] via-[#0d1e32] to-[#0a111c] text-slate-100"
      : "bg-gradient-to-tr from-[#f1faf6] via-[#ecfcf7] to-[#e0f7f1] text-slate-800",
    card: isNightMode
      ? "bg-[#112239]/80 backdrop-blur-xl border border-slate-700/60 shadow-xl shadow-black/35"
      : "bg-white/85 backdrop-blur-xl border border-emerald-100 shadow-md shadow-emerald-950/5",
    subCard: isNightMode ? "bg-[#162d4a]/90 border-slate-700/50" : "bg-emerald-50/40 border-emerald-100",
    textTitle: isNightMode ? "text-emerald-400" : "text-emerald-700",
    textSubtitle: isNightMode ? "text-emerald-300" : "text-emerald-600",
    textMuted: isNightMode ? "text-slate-400" : "text-slate-600",
    border: isNightMode ? "border-slate-700/50" : "border-emerald-100",
    tableHeader: isNightMode ? "bg-slate-800/80 text-emerald-400" : "bg-emerald-500/10 text-emerald-800",
    activeMenu:isNightMode
      ? "bg-gradient-to-r from-emerald-500/20 to-teal-500/5 border-l-4 border-emerald-400 text-emerald-400"
      : "bg-gradient-to-r from-emerald-50 to-teal-50/5 border-l-4 border-emerald-600 text-emerald-700 font-semibold",
    menuHover: isNightMode ? "hover:bg-slate-800/40 hover:text-slate-200" : "hover:bg-emerald-50/40 hover:text-emerald-900",
    badgeGreen: isNightMode ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-emerald-50 text-emerald-700 border border-emerald-200",
    badgeOrange: isNightMode ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : "bg-amber-50 text-amber-700 border border-amber-200",
    badgeCyan: isNightMode ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" : "bg-cyan-50 text-cyan-700 border border-cyan-200",
    sidebar: isNightMode ? "bg-[#0d1726]/95 border-slate-800/90" : "bg-white/95 border-emerald-100/90",
  };

  // Recharts Day/Night color mappings
  const chartTextFill = isNightMode ? "#94a3b8" : "#475569";
  const chartGridStroke = isNightMode ? "rgba(148, 163, 184, 0.1)" : "rgba(16, 185, 129, 0.1)";

  // Filter Alternatives based on search queries
  const filteredAlternatives = useMemo(() => {
    if (!searchQuery.trim()) return dynamicResults;
    const q = searchQuery.toLowerCase();
    return dynamicResults.filter(
      (a) => a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || (a.address && a.address.toLowerCase().includes(q))
    );
  }, [dynamicResults, searchQuery]);

  return (
    <div className={`min-h-screen relative flex flex-col font-sans select-none tracking-normal transition-colors duration-500 ${theme.bg}`}>
      
      {/* Toast Overlay Component Stacked in Bottom-Right */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8, x: 100 }}
              className={`p-4 rounded-xl shadow-lg border pointer-events-auto flex items-start gap-3 backdrop-blur-md ${
                t.type === "success"
                  ? "bg-slate-900/95 border-emerald-500 text-emerald-300"
                  : t.type === "error"
                  ? "bg-slate-900/95 border-rose-500 text-rose-300"
                  : "bg-slate-900/95 border-cyan-500 text-cyan-300"
              }`}
            >
              {t.type === "success" && <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />}
              {t.type === "error" && <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400" />}
              {t.type === "info" && <Info className="w-5 h-5 shrink-0 text-cyan-400" />}
              <div className="text-xs font-medium leading-relaxed">{t.message}</div>
              <button
                onClick={() => setToasts((prev) => prev.filter((toast) => toast.id !== t.id))}
                className="ml-auto text-slate-400 hover:text-slate-200 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* LOGIN VIEW PANEL */}
      {!isAuthenticated ? (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-radial from-slate-950 via-slate-900 to-zinc-950">
          
          {/* Cybernetic Gradient Circles Behind Card */}
          <div className="absolute top-1/4 left-1/3 -translate-x-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/3 translate-x-1/2 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl" />
          
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="w-full max-w-md relative z-10"
          >
            {/* Glossy Login Container */}
            <div className="bg-slate-900/80 backdrop-blur-2xl border border-slate-700/60 p-8 rounded-3xl shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500" />
              
              {/* Logo icon */}
              <div className="flex justify-center mb-6">
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl relative">
                  <Building className="w-10 h-10 text-emerald-400" />
                  <div className="absolute top-0 right-0 w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
                  <div className="absolute top-0 right-0 w-3 h-3 bg-cyan-400 rounded-full" />
                </div>
              </div>

              {/* Title Header */}
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Login SPK Bank Sampah
                </h2>
                <p className="text-slate-400 text-xs mt-2 leading-relaxed">
                  Masuk untuk mengelola sistem penentuan lokasi bank sampah Desa Purwosari.
                </p>
              </div>

              {/* Action Form */}
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-2">Username</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                      <UserIcon className="w-4 h-4 text-slate-400" />
                    </span>
                    <input
                      type="text"
                      className="w-full pl-10 pr-4 py-3 bg-slate-950/75 border border-slate-750 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/80 transition-all font-medium"
                      placeholder="Masukkan username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-2">Password</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                      <Lock className="w-4 h-4 text-slate-400" />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      className="w-full pl-10 pr-10 py-3 bg-slate-950/75 border border-slate-750 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/80 transition-all font-medium"
                      placeholder="Masukkan password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 group"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 text-slate-400 group-hover:text-slate-200" />
                      ) : (
                        <Eye className="w-4 h-4 text-slate-400 group-hover:text-slate-200" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full cursor-pointer relative overflow-hidden group py-3.5 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-950/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                  >
                    {loginLoading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>MASUK KE SISTEM</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Disclaimer */}
              <div className="mt-8 border-t border-slate-800 pt-5 text-center">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest leading-normal">
                  Akses khusus pengelola sistem Desa Purwosari
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        /* MAIN DASHBOARD APPLICATION INTERACTIVE LAYOUT */
        <div className="flex-1 flex overflow-hidden min-h-screen relative">
          
          {/* ANIMATED COLLAPSIBLE SIDEBAR MENU */}
          <aside
            className={`shrink-0 z-30 transition-all duration-300 border-r relative flex flex-col ${
              sidebarCollapsed ? "w-20" : "w-64"
            } ${theme.sidebar} hidden md:flex`}
          >
            {/* Header / Logo bar */}
            <div className={`p-5 flex items-center gap-3 border-b ${theme.border}`}>
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl">
                <Building className="w-5 h-5 text-emerald-500" />
              </div>
              {!sidebarCollapsed && (
                <div className="flex flex-col">
                  <span className="font-extrabold text-sm tracking-tight leading-none bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
                    SPK PURWOSARI
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mt-1">
                    METODE SMART
                  </span>
                </div>
              )}
            </div>

            {/* Navigation Menu List */}
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {[
                { id: "dashboard", label: "Dashboard", icon: Building },
                { id: "criteria", label: "Data Kriteria", icon: Sliders },
                { id: "scaling", label: "Skala Kriteria", icon: ClipboardList },
                { id: "alternatives", label: "Alternatif Lokasi", icon: MapPin },
                { id: "simulation", label: "Simulasi SMART", icon: SlidersHorizontal },
                { id: "calculations", label: "Detail Perhitungan", icon: BarChart3 },
                { id: "sensitivity", label: "Analisis Sensitivitas", icon: TrendingUp },
                { id: "history", label: "Riwayat", icon: HistoryIcon },
                { id: "export", label: "Export Laporan", icon: Download },
              ].map((item) => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    title={item.label}
                    className={`w-full cursor-pointer flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-medium transition-all duration-200 ${
                      isActive ? theme.activeMenu : `text-slate-400 hover:text-slate-100 ${theme.menuHover}`
                    }`}
                  >
                    <IconComponent className={`w-4 h-4 shrink-0 ${isActive ? "text-emerald-400" : "text-slate-400"}`} />
                    {!sidebarCollapsed && <span className="truncate leading-none">{item.label}</span>}
                  </button>
                );
              })}
            </nav>

            {/* Collapse view controller footer */}
            <div className={`p-4 border-t ${theme.border} flex items-center justify-between`}>
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className={`p-2 cursor-pointer rounded-xl hover:bg-slate-800/40 text-slate-400 hover:text-slate-100 transition-colors ${
                  sidebarCollapsed ? "mx-auto" : ""
                }`}
                title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              >
                <ChevronRight className={`w-4 h-4 transform transition-transform ${sidebarCollapsed ? "" : "rotate-180"}`} />
              </button>
            </div>
          </aside>

          {/* MOBILE SIDEBAR OUTSIDE WINDOW OVERLAY DRAWER */}
          <AnimatePresence>
            {mobileSidebarOpen && (
              <div className="fixed inset-0 z-50 flex md:hidden">
                {/* Backdrop overlay */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMobileSidebarOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                />

                {/* Main Drawer view container */}
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className={`w-64 relative flex flex-col h-full ${theme.sidebar} border-r shadow-2xl p-5`}
                >
                  <div className="flex items-center justify-between pb-5 border-b border-slate-700/50 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-emerald-500/10 rounded-xl">
                        <Building className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-extrabold text-sm tracking-tight bg-gradient-to-r from-emerald-500 to-teal-450 bg-clip-text text-transparent">
                          SPK PURWOSARI
                        </span>
                        <span className="text-[9px] font-bold text-slate-400">METODE SMART</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setMobileSidebarOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav className="flex-1 space-y-1 overflow-y-auto">
                    {[
                      { id: "dashboard", label: "Dashboard", icon: Building },
                      { id: "criteria", label: "Data Kriteria", icon: Sliders },
                      { id: "scaling", label: "Skala Kriteria", icon: ClipboardList },
                      { id: "alternatives", label: "Alternatif Lokasi", icon: MapPin },
                      { id: "simulation", label: "Simulasi SMART", icon: SlidersHorizontal },
                      { id: "calculations", label: "Detail Perhitungan", icon: BarChart3 },
                      { id: "sensitivity", label: "Analisis Sensitivitas", icon: TrendingUp },
                      { id: "history", label: "Riwayat", icon: HistoryIcon },
                      { id: "export", label: "Export Laporan", icon: Download },
                    ].map((item) => {
                      const IconComponent = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-medium transition-all ${
                            isActive ? theme.activeMenu : `text-slate-400 hover:text-slate-100 ${theme.menuHover}`
                          }`}
                        >
                          <IconComponent className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>

                  <div className="pt-4 border-t border-slate-700/50 mt-auto flex flex-col gap-3">
                    <div className="flex items-center gap-2.5 p-1">
                      <div className="w-7 h-7 bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/25">
                        <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-slate-300">{currentUser?.name}</span>
                        <span className="text-[9px] text-slate-500 font-medium">{currentUser?.role}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* RIGHT SIDE WORKSPACE WORKFLOW */}
          <div className="flex-1 flex flex-col overflow-y-auto min-w-0">
            
            {/* AMBIENT TOPNAV BAR WITH ACCOUNT INFO */}
            <header className={`p-4 shrink-0 border-b flex items-center justify-between sticky top-0 z-[20] backdrop-blur-lg ${theme.border} bg-[#0c1424]/40`}>
              
              <div className="flex items-center gap-3">
                {/* Mobile side-bar toggle */}
                <button
                  onClick={() => setMobileSidebarOpen(true)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/40 md:hidden"
                >
                  <Menu className="w-5 h-5" />
                </button>
                
                {/* Search control bar inside workspace view */}
                <div className="relative max-w-xs hidden sm:block">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    <Search className="w-4 h-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari lokasi bank sampah..."
                    className="w-56 pl-9 pr-3 py-2 bg-slate-900/40 border border-slate-700/50 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/80 transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Action Buttons, Dark mode toggle and Username details */}
              <div className="flex items-center gap-3 sm:gap-4 ml-auto">
                
                {/* Mode Siang / Mode Malam Button Toggle */}
                <button
                  onClick={() => {
                    setIsNightMode(!isNightMode);
                    showToast(`Mode ${!isNightMode ? "Malam" : "Siang"} diaktifkan`, "info");
                  }}
                  className={`p-2.5 cursor-pointer rounded-xl transition-all border ${theme.border} ${
                    isNightMode
                      ? "bg-slate-900/60 text-amber-400 border-slate-800"
                      : "bg-white/90 text-emerald-600 border-emerald-100"
                  } hover:scale-105 active:scale-95`}
                  title={isNightMode ? "Aktifkan Mode Siang" : "Aktifkan Mode Malam"}
                >
                  {isNightMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {/* Custom Notifications Bell with Simulated Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowNotificationDropdown(!showNotificationDropdown);
                      if (!showNotificationDropdown) {
                        showToast("Membuka notifikasi sistem", "info");
                      }
                    }}
                    className={`p-2.5 cursor-pointer relative rounded-xl hover:bg-slate-800/40 border ${theme.border} hover:scale-105`}
                  >
                    <Bell className="w-4 h-4 text-slate-400" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-400 rounded-full" />
                  </button>

                  <AnimatePresence>
                    {showNotificationDropdown && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute right-0 mt-2.5 w-64 p-4 rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl z-[90]"
                      >
                        <h4 className="text-xs font-bold text-white pb-2 border-b border-slate-800 mb-2">Notifikasi Sistem</h4>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          <div className="p-2 rounded bg-slate-800/40 text-[10px] text-slate-300 leading-normal">
                            <span className="font-semibold text-emerald-400">Sistem SMART aktif:</span> Perhitungan dilakukan secara realtime dari state.
                          </div>
                          <div className="p-2 rounded bg-slate-800/40 text-[10px] text-slate-300 leading-normal">
                            <span className="font-semibold text-emerald-400">Total alternatif:</span> 5 Lokasi Bank Sampah terdaftar dalam sistem.
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Profile Widget Box */}
                <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
                  <div className="text-right hidden md:block">
                    <p className="text-xs font-bold leading-none text-white">{currentUser?.name}</p>
                    <p className={`text-[10px] font-semibold mt-1 leading-none ${theme.textSubtitle}`}>{currentUser?.role}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2.5 cursor-pointer rounded-xl bg-gradient-to-r from-red-500/10 to-rose-500/5 hover:from-red-500/20 text-rose-400 border border-slate-800 hover:border-red-500/20 active:scale-95 transition-all flex items-center justify-center shrink-0"
                    title="Log Out dari Sistem"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

              </div>
            </header>

            {/* TAB CONTAINER WRAPPER FOR CHOSEN TAB */}
            <main className="flex-1 p-4 md:p-6 space-y-6">

              {/* --- DASHBOARD TABVIEW --- */}
              {activeTab === "dashboard" && (
                <div className="space-y-6">
                  {/* Premium Hero section with sparkles metadata info */}
                  <div className={`p-6 md:p-8 rounded-3xl relative overflow-hidden ${theme.card}`}>
                    <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-emerald-500/10 to-teal-500/5 blur-3xl pointer-events-none rounded-full" />
                    
                    <div className="max-w-2xl relative z-10">
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full mb-4">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">Sistem Pendukung Keputusan</span>
                      </div>
                      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
                        Penentuan Lokasi Bank Sampah <br />Desa Purwosari berbasis SMART
                      </h1>
                      <p className="text-slate-400 text-xs mt-3 leading-relaxed">
                        Evaluasi terintegrasi untuk menyaring letak fasilitas daur ulang ideal dengan parameter tata ruang, lingkungan, dan tanggapan sosiologis masyarakat desa.
                      </p>
                      
                      <div className="flex flex-wrap gap-3 mt-6">
                        <button
                          onClick={() => setActiveTab("simulasi")}
                          className="px-5 py-2.5 cursor-pointer bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs rounded-xl shadow-lg active:scale-95 transition-all flex items-center gap-2"
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                          <span>Mulai Simulasi Realtime</span>
                        </button>
                        <button
                          onClick={() => setActiveTab("alternatives")}
                          className="px-5 py-2.5 cursor-pointer bg-slate-800/80 hover:bg-slate-700/80 text-white font-semibold text-xs rounded-xl border border-slate-700 shadow shadow-black/20 active:scale-95 transition-all flex items-center gap-2"
                        >
                          <MapPin className="w-4 h-4" />
                          <span>Lihat Peringkat Lokasi</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Operational stats parameters */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Total Alternatif", value: "5 Lokasi", extra: "Penilaian Kompleks", color: "from-emerald-500/20 text-emerald-400", bg: "emerald" },
                      { label: "Total Kriteria", value: "5 Variabel", extra: "Pembobotan Kustom", color: "from-teal-500/20 text-teal-400", bg: "teal" },
                      { label: "Rekomendasi Utama", value: bestAlternative ? bestAlternative.name : "N/A", extra: `Skor SMART: ${bestAlternative?.totalScore || 0}`, color: "from-cyan-500/20 text-cyan-400", bg: "cyan" },
                      { label: "Metodologi SMART", value: "Multi-Kriteria", extra: "Normalisasi Dinamis", color: "from-amber-500/20 text-amber-500", bg: "amber" },
                    ].map((st, idx) => (
                      <div key={idx} className={`p-4 md:p-5 rounded-2xl relative overflow-hidden ${theme.card}`}>
                        <div className="flex flex-col h-full justify-between">
                          <span className={`text-[10px] font-bold text-slate-400 uppercase tracking-wider`}>{st.label}</span>
                          <div className="my-2.5">
                            <span className="text-sm md:text-base font-extrabold text-white block truncate">{st.value}</span>
                          </div>
                          <span className={`text-[10px] font-semibold flex items-center gap-1 text-slate-400`}>
                            <Activity className="w-3 h-3 text-emerald-400" />
                            {st.extra}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Village Vector Simulated Grid Map and Ranking Preview Panel */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    
                    {/* Realtime Ranking List */}
                    <div className="lg:col-span-5 flex flex-col justify-between">
                      <div className={`p-5 rounded-2xl h-full flex flex-col justify-between ${theme.card}`}>
                        <div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Peringkat Alternatif Teratas</h3>
                            <span className="px-2.5 py-0.5 text-[9px] font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">REALTIME</span>
                          </div>

                          <div className="space-y-3.5">
                            {dynamicResults.map((alt, index) => {
                              const isTop = index === 0;
                              return (
                                <div
                                  key={alt.code}
                                  onClick={() => setSelectedAltModal(alt)}
                                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                                    isTop
                                      ? "bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500/50 shadow-inner"
                                      : "bg-slate-800/30 border-slate-700/40 hover:bg-slate-800/60"
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={`w-6.5 h-6.5 rounded-lg flex items-center justify-center font-bold text-xs ${
                                      isTop ? "bg-emerald-500 text-slate-950 shadow-lg" : "bg-slate-700 text-slate-300"
                                    }`}>
                                      {index + 1}
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-xs font-bold text-slate-100">{alt.name}</span>
                                      <span className="text-[10px] text-slate-400 mt-1">{alt.code} • {alt.address}</span>
                                    </div>
                                  </div>

                                  <div className="text-right flex flex-col items-end">
                                    <span className="text-xs font-extrabold text-emerald-400">{alt.totalScore}</span>
                                    {isTop && (
                                      <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-500/20 text-emerald-400 rounded-lg mt-1">BEST RECOMMENDATION</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-4 mt-4 border-t border-slate-700/50 text-center">
                          <button
                            onClick={() => setActiveTab("calculations")}
                            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <span>Lihat rincian kalkulasi matriks</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Simulated High-Fi Village map with pulsed pins */}
                    <div className="lg:col-span-7">
                      <div className={`p-5 rounded-2xl flex flex-col justify-between h-full ${theme.card}`}>
                        <div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-3">
                            <div>
                              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Simulasi Layout Spasial Desa Purwosari</h3>
                              <p className="text-[10px] text-slate-400 mt-1">Interaksi marker spasial alternatif lokasi terdaftar.</p>
                            </div>
                            <span className="px-2 py-0.5 text-[9px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 rounded-md">MAP VIEWER</span>
                          </div>

                          {/* Grid layout pretending to be virtual blueprint map of Purwosari village */}
                          <div className="relative h-64 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-inner flex items-center justify-center">
                            
                            {/* Technical blueprints grid */}
                            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px]" />
                            <div className="absolute inset-0 opacity-15 bg-grid border-slate-850" />
                            
                            {/* Organic canvas shapes mimicking boundary contours */}
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4/5 h-4/5 border border-dashed border-emerald-500/20 rounded-full pointer-events-none" />
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/5 h-3/5 border border-emerald-500/10 rounded-3xl rotate-45 pointer-events-none" />
                            
                            {/* Blue scale contour rivers */}
                            <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none">
                              <path d="M-10 120 C 80 140, 150 70, 240 130 T 400 90" fill="none" stroke="#06b6d4" strokeWidth="4" />
                              <path d="M-10 200 C 120 180, 180 240, 280 190 T 500 220" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 4" />
                            </svg>

                            {/* Live locations markers pin */}
                            {dynamicResults.map((alt) => {
                              const isTop = alt.rank === 1;
                              const posX = alt.lat ?? 50;
                              const posY = alt.lng ?? 50;
                              return (
                                <button
                                  key={alt.code}
                                  onClick={() => setSelectedAltModal(alt)}
                                  className="absolute group hover:z-20 cursor-pointer"
                                  style={{ left: `${posX}%`, top: `${posY}%` }}
                                >
                                  {/* Pulsing visual halo ring */}
                                  <span className={`absolute -left-1/2 -top-1/2 w-6 h-6 rounded-full opacity-65 -translate-x-1.5 -translate-y-1.5 ${
                                    isTop ? "bg-emerald-400 marker-pulse" : "bg-cyan-400/40"
                                  }`} />
                                  
                                  {/* Inner solid Dot */}
                                  <div className={`w-3.5 h-3.5 rounded-full relative z-10 border shadow-md ${
                                    isTop ? "bg-emerald-400 border-slate-950 scale-110" : "bg-cyan-500 border-white"
                                  }`} />

                                  {/* Dynamic Tooltip Label */}
                                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-slate-950 text-white border border-slate-700/80 rounded-lg p-2 text-left shadow-lg transition-transform duration-150 z-30 w-32 shrink-0 pointer-events-none">
                                    <p className="text-[9px] font-extrabold text-emerald-400 uppercase leading-none">{alt.code}</p>
                                    <p className="text-[10px] font-bold text-slate-100 truncate mt-0.5">{alt.name}</p>
                                    <p className="text-[9px] text-slate-400 mt-1">SMART score: {alt.totalScore}</p>
                                    <p className="text-[9px] font-semibold text-slate-500">Rank: #{alt.rank}</p>
                                  </div>
                                </button>
                              );
                            })}

                            <div className="absolute bottom-2.5 left-3 bg-slate-950/80 border border-slate-800 rounded-lg py-1.5 px-2.5 flex items-center gap-4 text-[9px] text-slate-300 font-semibold backdrop-blur-md">
                              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />Rekomendasi Utama</span>
                              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />Alternatif Lain</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-[10px] text-slate-400 italic mt-3 text-center leading-normal">
                          *Klik pada pin peta di atas untuk melihat detail analisis kriteria dari masing-masing alternatif lokasi.
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}


              {/* --- DATA KRITERIA TABVIEW --- */}
              {activeTab === "criteria" && (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl ${theme.card}`}>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Evaluasi Kriteria SMART</h3>
                    <p className="text-slate-450 text-xs leading-relaxed">
                      Lakukan penggeseran bobot penilaian kriteria. Bobot bersifat adaptif dan digunakan sebagai pembagi normal sebelum perkalian utility alternatif lokasi.
                    </p>
                  </div>

                  {/* Warning dynamic card on weights sum check */}
                  {totalCriteriaWeight !== 100 && (
                    <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-amber-300 leading-none">Pemberitahuan Proporsi Bobot ({totalCriteriaWeight}%)</h4>
                        <p className="text-[10px] text-amber-200 mt-1.5 leading-normal">
                          Total jumlah bobot saat ini tidak sama dengan 100%. Algoritma secara otomatis akan melakukan normalisasi bobot rasio pembobotan sehingga kalkulasi preferensi SMART tetap valid dan adil.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Criteria cards list */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {criterias.map((c) => (
                      <div key={c.code} className={`p-5 rounded-2xl flex flex-col justify-between ${theme.card}`}>
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-slate-800 text-slate-300 rounded-lg">{c.code}</span>
                            <span className={`px-2.5 py-0.5 text-[9px] font-extrabold rounded-lg tracking-wider ${
                              c.type === "Benefit" ? theme.badgeGreen : theme.badgeOrange
                            }`}>
                              {c.type === "Benefit" ? "BENEFIT (LEBIH BESAR LEBIH BAIK)" : "COST (LEBIH KECIL LEBIH BAIK)"}
                            </span>
                          </div>

                          <h4 className="text-xs font-bold text-white mb-2">{c.name}</h4>
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Bobot mentah: <span className="font-bold text-white">{c.weight}%</span>
                          </p>

                          {/* Dynamic progress meter */}
                          <div className="w-full bg-slate-850 h-1.5 rounded-full overflow-hidden mt-3">
                            <div
                              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full"
                              style={{ width: `${Math.min(c.weight, 100)}%` }}
                            />
                          </div>

                          {/* Responsive Slider input control */}
                          <div className="mt-5 space-y-2">
                            <div className="flex justify-between items-center text-[9px] text-slate-450">
                              <span>Atur Bobot</span>
                              <span className="text-slate-200 font-bold">{c.weight}%</span>
                            </div>
                            <input
                              type="range"
                              min="1"
                              max="100"
                              step="0.5"
                              value={c.weight}
                              onChange={(e) => handleWeightChange(c.code, parseFloat(e.target.value))}
                              className="w-full select-none cursor-pointer accent-emerald-500 bg-slate-800 h-1.5 rounded-lg appearance-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-end gap-3.5 pt-4">
                    <button
                      onClick={handleResetWeights}
                      className="px-4 py-2 cursor-pointer text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/40 border border-slate-700/60 rounded-xl transition duration-200"
                    >
                      Reset Bobot
                    </button>
                    <button
                      onClick={handleNormalizeWeights}
                      className="px-4 py-2 cursor-pointer text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow transition duration-200"
                    >
                      Normalisasi Otomatis Ke 100%
                    </button>
                    <button
                      onClick={handleSaveWeights}
                      className="px-5 py-2 cursor-pointer text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-slate-950 rounded-xl shadow active:scale-95 transition duration-200 font-extrabold"
                    >
                      Simpan Bobot Permanen
                    </button>
                  </div>
                </div>
              )}


              {/* --- SKALA KRITERIA TABVIEW --- */}
              {activeTab === "scaling" && (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl ${theme.card}`}>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Penjadwalan & Matriks Skala Kriteria</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Penilaian alternatif menggunakan skala absolut 1 sampai 5. Di bawah ini merupakan standarisasi batas pengukuran dari masing-masing parameter.
                    </p>
                  </div>

                  {/* Interactive accordion lists */}
                  <div className="space-y-4">
                    {scales.map((cat) => {
                      const isAdding = editingScaleCriteriaId === cat.id;
                      return (
                        <div key={cat.id} className={`p-5 rounded-2xl ${theme.card}`}>
                          <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
                            <span className="text-xs font-bold text-white">{cat.name}</span>
                            
                            {!isAdding ? (
                              <button
                                onClick={() => setEditingScaleCriteriaId(cat.id)}
                                className="px-3 py-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-[10px] font-bold rounded-lg border border-emerald-500/20 flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tambah Batas Skala</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => setEditingScaleCriteriaId(null)}
                                className="px-3 py-1 bg-slate-800 text-slate-300 text-[10px] font-bold rounded-lg cursor-pointer"
                              >
                                Batal
                              </button>
                            )}
                          </div>

                          {/* Dynamic editing inline module */}
                          {isAdding && (
                            <div className="mb-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Skor Pembanding</label>
                                <select
                                  value={newScaleScore}
                                  onChange={(e) => setNewScaleScore(parseInt(e.target.value))}
                                  className="w-full py-1.5 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-400"
                                >
                                  {[1, 2, 3, 4, 5].map((sn) => (
                                    <option key={sn} value={sn}>
                                      {sn} - {sn === 5 ? "Sangat Kuat" : sn === 1 ? "Sangat Lemah" : "Tingkat " + sn}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Label Kualitatif</label>
                                <input
                                  type="text"
                                  value={newScaleLabel}
                                  onChange={(e) => setNewScaleLabel(e.target.value)}
                                  placeholder="Sangat Luas, Sedang, dll."
                                  className="w-full py-1.5 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Rentang Fisik (Kuantitatif)</label>
                                <input
                                  type="text"
                                  value={newScaleRange}
                                  onChange={(e) => setNewScaleRange(e.target.value)}
                                  placeholder="> 150 m2, atau < 50 kg"
                                  className="w-full py-1.5 px-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
                                />
                              </div>
                              <div className="sm:col-span-3 flex justify-end">
                                <button
                                  onClick={() => handleAddScale(cat.id)}
                                  className="px-4 py-2 cursor-pointer text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg flex items-center gap-1"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>Simpan Skala</span>
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Grid matrix of existing parameters in clean form */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                            {cat.items.map((item) => (
                              <div key={item.id} className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800 relative group">
                                <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center font-extrabold text-[11px]">
                                  {item.score}
                                </span>
                                <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-tight">{item.label}</h5>
                                <p className="text-[10px] text-slate-400 mt-1 leading-normal pb-4">{item.range}</p>
                                
                                <button
                                  onClick={() => handleDeleteScale(cat.id, item.id)}
                                  className="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 p-1 bg-red-500/20 text-red-400 hover:bg-red-500 text-white rounded transition-all cursor-pointer"
                                  title="Hapus Nilai Skala"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}


              {/* --- ALTERNATIF LOKASI TABVIEW --- */}
              {activeTab === "alternatives" && (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl ${theme.card}`}>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Alternatif Lokasi Bank Sampah Purwosari</h3>
                    <p className="text-slate-405 text-xs leading-relaxed">
                      Daftar 5 lokasi pengusulan utama. Anda dapat menyesuaikan rating kriteria (C1-C5) pada masing masing lokasi secara realtime.
                    </p>
                  </div>

                  {/* Alternatives List in Card Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAlternatives.map((alt) => {
                      const isTopRank = alt.rank === 1;
                      return (
                        <div key={alt.code} className={`p-5 rounded-3xl relative overflow-hidden flex flex-col justify-between ${theme.card}`}>
                          
                          {/* Photo placeholder simulated gradient header space */}
                          <div className="h-32 rounded-2xl bg-gradient-to-tr from-slate-900 via-emerald-950/75 to-slate-900 relative mb-4 flex items-center justify-center overflow-hidden border border-slate-800 shadow-inner">
                            <div className="absolute inset-0 opacity-15 bg-grid bg-[size:12px_12px]" />
                            <Building className="w-12 h-12 text-emerald-500/35 relative z-10" />
                            <div className="absolute bottom-3 left-3 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800 text-[10px] font-extrabold text-white">
                              {alt.code}
                            </div>

                            {/* Badge Peringkat */}
                            <span className="absolute top-3 right-3 shrink-0 px-2.5 py-1 rounded-lg text-[9px] font-extrabold tracking-wider border border-emerald-500 bg-slate-900 text-emerald-400">
                              RANK #{alt.rank}
                            </span>
                          </div>

                          <div>
                            <h4 className="text-sm font-bold text-slate-100">{alt.name}</h4>
                            <p className="text-[10px] text-slate-400 mt-1">{alt.address}</p>

                            {/* Grid score rating display pills */}
                            <div className="mt-4 pt-3 border-t border-slate-800/80">
                              <span className="text-[9px] font-extrabold uppercase tracking-wide text-indigo-400">Peringkat Nilai Mentah (Skala 1-5):</span>
                              <div className="grid grid-cols-5 gap-2 mt-2">
                                {criterias.map((c) => (
                                  <div key={c.code} className="text-center p-1.5 rounded-lg bg-slate-900/60 border border-slate-800">
                                    <p className="text-[8px] font-bold text-slate-500 leading-none">{c.code}</p>
                                    <p className="text-xs font-semibold text-emerald-400 mt-1 leading-none">{alt.scores[c.code] || 0}</p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* SMART results stats bar */}
                            <div className="mt-4 p-3 rounded-xl bg-slate-900/40 border border-slate-800/65 flex items-center justify-between">
                              <span className="text-[10px] font-medium text-slate-400">Skor Preferensi SMART</span>
                              <span className="text-xs font-extrabold text-emerald-400">{alt.totalScore}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 mt-5">
                            <button
                              onClick={() => setSelectedAltModal(alt)}
                              className="py-2 px-3 cursor-pointer text-[10.5px] font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-xl border border-slate-700/80 text-center active:scale-95 transition-all"
                            >
                              Detail Lokasi
                            </button>
                            <button
                              onClick={() => openEditAlternative(alt)}
                              className="py-2 px-3 cursor-pointer text-[10.5px] font-bold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-slate-950 rounded-xl text-center active:scale-95 transition-all font-extrabold"
                            >
                              Edit Score (1-5)
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Inline Score Editor Pop-up Modal Panel */}
                  <AnimatePresence>
                    {editingAltId && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setEditingAltId(null)} />
                        
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full relative z-10 shadow-2xl"
                        >
                          <h4 className="text-sm font-bold text-white mb-2">Penyesuaian Skor Kriteria: {editingAltId}</h4>
                          <p className="text-[10.5px] text-slate-400 mb-4 leading-normal">
                            Ubah peringkat matriks internal alternatif dari rentang 1 sampai 5. Model akan melakukan rekomputasi SMART secara dinamis.
                          </p>

                          <div className="space-y-4">
                            {criterias.map((c) => {
                              const currVal = editFormScores[c.code] || 3;
                              return (
                                <div key={c.code} className="grid grid-cols-12 gap-2 items-center">
                                  <div className="col-span-5">
                                    <span className="text-[10px] font-bold text-slate-200">{c.code} - {c.name}</span>
                                    <span className="block text-[8px] text-slate-500 italic mt-0.5">{c.type}</span>
                                  </div>
                                  
                                  <div className="col-span-2">
                                    <span className="px-2 py-1 text-xs font-bold text-emerald-400 bg-slate-950 block text-center rounded-lg border border-slate-800">
                                      {currVal}
                                    </span>
                                  </div>

                                  <div className="col-span-5">
                                    <input
                                      type="range"
                                      min="1"
                                      max="5"
                                      step="1"
                                      value={currVal}
                                      onChange={(e) => {
                                        const v = parseInt(e.target.value);
                                        setEditFormScores((prev) => ({ ...prev, [c.code]: v }));
                                      }}
                                      className="w-full cursor-pointer accent-emerald-400 h-1 rounded-lg"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
                            <button
                              onClick={() => setEditingAltId(null)}
                              className="px-4 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              onClick={() => saveAlternativeScores(editingAltId)}
                              className="px-5 py-2 cursor-pointer text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl"
                            >
                              Simpan Perubahan
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              )}


              {/* --- SIMULASI SMART --- */}
              {activeTab === "simulation" && (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl ${theme.card}`}>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Simulasi Realtime Analisis SMART</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Simulasikan bobot kustom Anda secara dinamis. Grafik di panel sebelah kanan akan berubah realtime ketika Anda mengubah slider di panel sebelah kiri.
                    </p>
                  </div>

                  {/* Primary Grid Workspace */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    
                    {/* Controls Panel */}
                    <div className="lg:col-span-5 space-y-6">
                      <div className={`p-5 rounded-2xl flex flex-col justify-between ${theme.card}`}>
                        <div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
                            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-tight">Preset Skenario Bobot</h4>
                            <span className="p-1 text-[9px] font-bold text-emerald-400">PRESETS</span>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              onClick={() => applyPreset("default")}
                              className="py-2.5 px-3 cursor-pointer text-[10px] font-extrabold text-slate-300 hover:text-white bg-slate-900 border border-slate-700/50 rounded-xl hover:border-emerald-500/50 transition-all text-left flex items-center justify-between"
                            >
                              <span>1. Default Desa</span>
                              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                            </button>
                            <button
                              onClick={() => applyPreset("akses")}
                              className="py-2.5 px-3 cursor-pointer text-[10px] font-extrabold text-slate-300 hover:text-white bg-slate-900 border border-slate-700/50 rounded-xl hover:border-emerald-500/50 transition-all text-left flex items-center justify-between"
                            >
                              <span>2. Akses Utama</span>
                              <Activity className="w-3.5 h-3.5 text-indigo-400" />
                            </button>
                            <button
                              onClick={() => applyPreset("lahan")}
                              className="py-2.5 px-3 cursor-pointer text-[10px] font-extrabold text-slate-300 hover:text-white bg-slate-900 border border-slate-700/50 rounded-xl hover:border-emerald-500/50 transition-all text-left flex items-center justify-between"
                            >
                              <span>3. Lahan Dominan</span>
                              <Building className="w-3.5 h-3.5 text-cyan-400" />
                            </button>
                            <button
                              onClick={() => applyPreset("volume")}
                              className="py-2.5 px-3 cursor-pointer text-[10px] font-extrabold text-slate-300 hover:text-white bg-slate-900 border border-slate-700/50 rounded-xl hover:border-emerald-500/50 transition-all text-left flex items-center justify-between"
                            >
                              <span>4. Volume Sampah</span>
                              <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
                            </button>
                          </div>
                        </div>

                        {/* Reset criteria button */}
                        <div className="pt-3.5 mt-3 px-1 border-t border-slate-800">
                          <button
                            onClick={() => applyPreset("reset")}
                            className="w-full py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white rounded-xl text-center font-semibold text-[10px] border border-slate-800 cursor-pointer"
                          >
                            Reset Bobot Rata (20.0% Per Kriteria)
                          </button>
                        </div>
                      </div>

                      {/* Interactive Sliders list wrapper */}
                      <div className={`p-5 rounded-2xl ${theme.card}`}>
                        <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
                          <h4 className="text-xs font-bold text-slate-200 uppercase tracking-tight font-extrabold">Tuas Modifikasi Sliders</h4>
                          <span className="text-[10px] font-bold text-slate-300 p-0.5">Total: {totalCriteriaWeight}%</span>
                        </div>

                        <div className="space-y-4">
                          {criterias.map((c) => (
                            <div key={c.code} className="space-y-1.5 p-3 rounded-xl bg-slate-900/40 border border-slate-800">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-slate-200 text-xs">{c.code} - {c.name}</span>
                                <span className="font-bold text-emerald-400 text-xs">{c.weight}%</span>
                              </div>
                              <input
                                type="range"
                                min="1"
                                max="100"
                                step="0.5"
                                value={c.weight}
                                onChange={(e) => handleWeightChange(c.code, parseFloat(e.target.value))}
                                className="w-full cursor-pointer accent-emerald-400 h-1.5 rounded-lg select-none"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Chart Visualization Panel */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className={`p-5 rounded-2xl flex flex-col justify-between h-full ${theme.card}`}>
                        <div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Hasil Ranking Preferensi Utama</h4>
                            <span className="px-2.5 py-0.5 text-[9px] font-extrabold bg-emerald-500/10 text-emerald-400 rounded-full">REALTIME UPDATE</span>
                          </div>

                          {/* Recharts dynamic container */}
                          <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={dynamicResults}
                                layout="vertical"
                                margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
                              >
                                <XAxis type="number" domain={[0, 1]} stroke={chartTextFill} fontSize={10} />
                                <YAxis dataKey="name" type="category" stroke={chartTextFill} fontSize={10} width={90} />
                                <RechartsTooltip
                                  cursor={{ fill: "rgba(16, 185, 129, 0.05)" }}
                                  contentStyle={{
                                    backgroundColor: "#0f172a",
                                    border: "1px solid #334155",
                                    borderRadius: "8px",
                                    fontSize: "11px",
                                    color: "#fff",
                                  }}
                                />
                                <Bar dataKey="totalScore" radius={[0, 8, 8, 0]} barSize={16}>
                                  {dynamicResults.map((entry, index) => {
                                    // Make top recommendation gold/emerald glow
                                    const isTop = index === 0;
                                    return (
                                      <Cell
                                        key={`cell-${index}`}
                                        fill={isTop ? "#10b981" : "#0ea5e9"}
                                      />
                                    );
                                  })}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>

                          {/* Insight Generator box */}
                          <div className={`p-4 rounded-xl border mt-4 ${theme.subCard}`}>
                            <div className="flex items-start gap-2.5">
                              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                              <div className="text-[11.5px] leading-relaxed text-slate-300">
                                <span className="font-bold text-white text-xs block mb-1">Rekomendasi Berdasar Perubahan Bobot</span>
                                Lokasi <strong className="text-emerald-400">{bestAlternative?.name}</strong> menempati prioritas utama dengan skor preferensi tertinggi sebesar <strong>{bestAlternative?.totalScore}</strong>. Model SMART mendemonstrasikan kelayakan optimal sosiologis fisik di daerah ini.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              )}


              {/* --- DETAIL PERHITUNGAN TABVIEW --- */}
              {activeTab === "calculations" && (
                <div className="space-y-6">
                  {/* Stepper controllers header links */}
                  <div className={`p-4 rounded-2xl ${theme.card} flex flex-wrap gap-2 items-center justify-between`}>
                    <div className="flex flex-wrap gap-2">
                      {[
                        "1. Matriks Keputusan",
                        "2. Normalisasi / Utility",
                        "3. Perkalian Bobot",
                        "4. Ranking Akhir",
                      ].map((nm, idx) => (
                        <button
                          key={idx}
                          onClick={() => setCalcStep(idx)}
                          className={`px-4 py-2 cursor-pointer text-xs font-bold rounded-xl transition duration-200 ${
                            calcStep === idx
                              ? "bg-emerald-500 text-slate-950 font-extrabold shadow-md shadow-emerald-500/10"
                              : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {nm}
                        </button>
                      ))}
                    </div>

                    <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider hidden lg:block">
                      ALGORITMA SMART REALTIME
                    </div>
                  </div>

                  {/* Math Formula Card Block */}
                  <div className={`p-5 rounded-2xl ${theme.card} border-l-4 border-emerald-500`}>
                    <div className="flex items-start gap-4">
                      <HelpCircle className="w-6 h-6 text-emerald-400 shrink-0" />
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wide">Panduan Perhitungan SMART</h4>
                        <p className="text-[11px] text-slate-400 leading-normal">
                          Metode SMART (Simple Multi-Attribute Rating Technique) mengubah parameter kualitatif kualifikasi menjadi rasio utilitas linear berbasis kriteria bertipe.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2.5">
                          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                            <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider block">Kriteria Benefit (Keuntungan):</span>
                            <code className="text-xs text-white block mt-1">U(i) = (C_i - C_min) / (C_max - C_min)</code>
                          </div>
                          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider block">Kriteria Cost (Beban/Biaya):</span>
                            <code className="text-xs text-white block mt-1">U(i) = (C_max - C_i) / (C_max - C_min)</code>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* STEP CONTENT SWITCHERS OVER THE COMPONENT */}
                  <AnimatePresence mode="wait">
                    {calcStep === 0 && (
                      <motion.div
                        key="step0"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-5 rounded-2xl ${theme.card} overflow-x-auto`}
                      >
                        <div className="flex justify-between items-center pb-3 border-b border-slate-800/80 mb-4">
                          <h4 className="text-xs font-bold text-white uppercase tracking-tight">Step 1: Matriks Keputusan Utama (Nilai Mentah)</h4>
                          <span className="text-[10px] text-slate-400">Dimensi awal diisi dari range 1 sampai 5</span>
                        </div>
                        
                        <table className="w-full text-left text-xs min-w-max border-collapse">
                          <thead>
                            <tr className="border-b border-slate-800 bg-slate-900/60 font-semibold text-emerald-400">
                              <th className="p-3">Alternatif</th>
                              <th className="p-3">Nama Lokasi</th>
                              {criterias.map((c) => (
                                <th key={c.code} className="p-3 text-center">{c.name} ({c.code})</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {alternatives.map((alt) => (
                              <tr key={alt.code} className="hover:bg-slate-800/20 text-slate-300">
                                <td className="p-3 font-extrabold text-white">{alt.code}</td>
                                <td className="p-3 font-medium">{alt.name}</td>
                                {criterias.map((c) => (
                                  <td key={c.code} className="p-3 text-center">{alt.scores[c.code] ?? 0}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </motion.div>
                    )}

                    {calcStep === 1 && (
                      <motion.div
                        key="step1"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-5 rounded-2xl ${theme.card} overflow-x-auto`}
                      >
                        <div className="flex justify-between items-center pb-3 border-b border-slate-800/80 mb-4">
                          <h4 className="text-xs font-bold text-white uppercase tracking-tight">Step 2: Menghitung Matriks Utility (Skala Linear 0 - 1)</h4>
                          <span className="text-[10px] text-slate-400">Nilai normalisasi minimum-maksimum criteria</span>
                        </div>
                        
                        <table className="w-full text-left text-xs min-w-max border-collapse">
                          <thead>
                            <tr className="border-b border-slate-800 bg-slate-900/60 font-semibold text-emerald-400">
                              <th className="p-3">Alternatif</th>
                              <th className="p-3">Nama Lokasi</th>
                              {criterias.map((c) => (
                                <th key={c.code} className="p-3 text-center">{c.code} ({c.type})</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {dynamicResults.map((alt) => (
                              <tr key={alt.code} className="hover:bg-slate-800/20 text-slate-300">
                                <td className="p-3 font-extrabold text-white">{alt.code}</td>
                                <td className="p-3 font-medium">{alt.name}</td>
                                {criterias.map((c) => (
                                  <td key={c.code} className="p-3 text-center font-mono">
                                    {alt.utilities[c.code] !== undefined ? alt.utilities[c.code].toFixed(3) : "1.000"}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </motion.div>
                    )}

                    {calcStep === 2 && (
                      <motion.div
                        key="step2"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-5 rounded-2xl ${theme.card} overflow-x-auto`}
                      >
                        <div className="flex justify-between items-center pb-3 border-b border-slate-800/80 mb-4">
                          <h4 className="text-xs font-bold text-white uppercase tracking-tight">Step 3: Matriks Perkalian Bobot Normal</h4>
                          <span className="text-[10px] text-slate-400">Nilai utility dikalikan porsi bobot proporsional kriteria</span>
                        </div>
                        
                        <table className="w-full text-left text-xs min-w-max border-collapse">
                          <thead>
                            <tr className="border-b border-slate-800 bg-slate-900/60 font-semibold text-emerald-400">
                              <th className="p-3">Alternatif</th>
                              <th className="p-3">Nama Lokasi</th>
                              {criterias.map((c) => (
                                <th key={c.code} className="p-3 text-center">{c.code}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {dynamicResults.map((alt) => {
                              const totalW = criterias.reduce((s, c) => s + c.weight, 0);
                              return (
                                <tr key={alt.code} className="hover:bg-slate-800/20 text-slate-300">
                                  <td className="p-3 font-extrabold text-white">{alt.code}</td>
                                  <td className="p-3 font-medium">{alt.name}</td>
                                  {criterias.map((crit) => {
                                    const ut = alt.utilities[crit.code] ?? 0;
                                    const normW = totalW > 0 ? crit.weight / totalW : 0;
                                    const pScore = ut * normW;
                                    return (
                                      <td key={crit.code} className="p-3 text-center font-mono">
                                        {pScore.toFixed(4)}
                                      </td>
                                    );
                                  })}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </motion.div>
                    )}

                    {calcStep === 3 && (
                      <motion.div
                        key="step3"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-5 rounded-2xl ${theme.card} overflow-x-auto`}
                      >
                        <div className="flex justify-between items-center pb-3 border-b border-slate-800/80 mb-4">
                          <h4 className="text-xs font-bold text-white uppercase tracking-tight">Step 4: Skor Preferensi Akhir & Urutan Rekomendasi</h4>
                          <span className="text-[10px] text-slate-400">Diurutkan berdasarkan total penjumlahan skor tertinggi</span>
                        </div>
                        
                        <table className="w-full text-left text-xs min-w-max border-collapse">
                          <thead>
                            <tr className="border-b border-slate-800 bg-slate-900/60 font-semibold text-emerald-400">
                              <th className="p-3 text-center">Urutan Rank</th>
                              <th className="p-3">Kode Alternatif</th>
                              <th className="p-3">Nama Lokasi</th>
                              <th className="p-3">Alamat</th>
                              <th className="p-3 text-right">Skor Preferensi SMART</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {dynamicResults.map((alt, index) => (
                              <tr key={alt.code} className="hover:bg-slate-800/20 text-slate-300">
                                <td className="p-3 text-center">
                                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${
                                    index === 0 ? "bg-emerald-500 text-slate-950 font-black" : "bg-slate-800 text-slate-400"
                                  }`}>
                                    #{index + 1}
                                  </span>
                                </td>
                                <td className="p-3 font-extrabold text-white">{alt.code}</td>
                                <td className="p-3 font-semibold text-slate-200">{alt.name}</td>
                                <td className="p-3 font-medium text-slate-400">{alt.address}</td>
                                <td className="p-3 text-right font-mono font-black text-emerald-400 text-sm">{alt.totalScore}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}


              {/* --- ANALISIS SENSITIVITAS --- */}
              {activeTab === "sensitivity" && (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl ${theme.card}`}>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Simulasi Sensitivitas & Radar Chart Comparison</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Lakukan pengujian respon peringkat jika prioritas parameter dinaikkan salah satunya secara signifikan. Bandingkan profil dua kandidat terkuat secara visual.
                    </p>
                  </div>

                  {/* Top: scenarios card trigger and results display */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {SENSITIVITY_SCENARIOS.map((sc) => {
                      return (
                        <div key={sc.code} className={`p-4 rounded-2xl flex flex-col justify-between ${theme.card}`}>
                          <div>
                            <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/10 text-indigo-400 rounded-lg block w-max uppercase mb-3">SCENARIO TEST</span>
                            <h4 className="text-xs font-bold text-white mb-2">{sc.name}</h4>
                            <p className="text-[10px] text-slate-405 leading-relaxed mb-4">{sc.description}</p>
                          </div>
                          
                          <button
                            onClick={() => {
                              // Trigger state updating weight offsets and toasts
                              const nextCriterias = criterias.map((c) => {
                                const adjust = sc.adjustments[c.code] ?? 0;
                                return {
                                  ...c,
                                  weight: adjust > 0 ? c.weight + adjust : c.weight,
                                };
                              });
                              setCriterias(nextCriterias);
                              showToast(`Skenario ${sc.name} diterapkan ke dashboard!`, "success");
                              setActiveTab("simulasi");
                            }}
                            className="w-full py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded-xl text-center text-[10px] font-bold text-slate-300 hover:text-white transition cursor-pointer"
                          >
                            Terapkan Mutasi Pengujian
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Below: Radar chart comparisons candidate 2 VS candidate 3 */}
                  <div className={`p-5 rounded-3xl ${theme.card}`}>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-805/80 mb-4">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider">Perbandingan Profil Kinerja (Radar Chart)</h4>
                        <p className="text-[10.5px] text-slate-400 mt-1">Mengukur keunggulan absolut kriteria dari Lokasi Balai Desa (A2) lawan Dekat Lapangan (A3)</p>
                      </div>
                      <span className="px-2 py-0.5 text-[9px] text-slate-300 font-bold bg-emerald-500/10 rounded border border-emerald-500/20">RADAR GRAPH</span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                      {/* Radar widget */}
                      <div className="lg:col-span-7 h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart
                            cx="50%"
                            cy="50%"
                            outerRadius="75%"
                            data={criterias.map((c) => {
                              const a2Val = alternatives.find((alt) => alt.code === "A2")?.scores[c.code] ?? 3;
                              const a3Val = alternatives.find((alt) => alt.code === "A3")?.scores[c.code] ?? 3;
                              return {
                                subject: c.name,
                                A2_BalaiDesa: a2Val,
                                A3_Lapangan: a3Val,
                              };
                            })}
                          >
                            <PolarGrid stroke={chartGridStroke} />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: chartTextFill, fontSize: 9 }} />
                            <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fill: chartTextFill }} />
                            <Radar name="Balai Desa (A2)" dataKey="A2_BalaiDesa" stroke="#10b981" fill="#10b981" fillOpacity={0.25} />
                            <Radar name="Lapangan Gn Slamet V (A3)" dataKey="A3_Lapangan" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.25} />
                            <Legend wrapperStyle={{ fontSize: "10px", color: chartTextFill }} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Descriptive breakdown list */}
                      <div className="lg:col-span-5 space-y-4">
                        <h5 className="text-[11px] font-bold text-white uppercase tracking-wider border-b border-slate-850 pb-2">Analisis Kekuatan Lahan Dinamik</h5>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Grafik radar di samping mendemonstrasikan perbandingan performa kandidat:
                        </p>
                        <ul className="space-y-3.5 text-[11px] text-slate-405">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span><strong>Balai Desa (A2)</strong> mencatatkan keunggulan mutlak pada kelancaran <strong>Volume Sampah Desa (C5: Skala 5)</strong> dan <strong>Akses Jalan kendaraan angkut (C2: Skala 5)</strong>.</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                            <span><strong>Lapangan Gn Slamet V (A3)</strong> memiliki daya saing dominan untuk parameter ketersediaan <strong>Ketersediaan Lahan (C4: Skala 4)</strong> dibanding Balai Desa yang kawasannya padat.</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}


              {/* --- RIWAYAT TABVIEW --- */}
              {activeTab === "history" && (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl ${theme.card}`}>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Riwayat Simulasi Pembobotan SMART</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Sistem menyimpan jejak perubahan slider bobot kustom dalam session berjalan ini secara terarsip. Anda dapat menggunakan ulang konfigurasi tersebut.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {histories.map((hist) => (
                      <div key={hist.id} className={`p-5 rounded-2xl transition hover:border-slate-650 ${theme.card} flex flex-wrap items-center justify-between gap-4 relative`}>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-0.5 text-[10px] font-extrabold bg-slate-800 text-slate-300 rounded-lg">{hist.date}</span>
                            <h4 className="text-xs font-bold text-white leading-none">{hist.scenarioName}</h4>
                          </div>
                          <p className="text-[10.5px] text-slate-400 leading-normal">
                            Rekomendasi Terbaik: <strong className="text-emerald-400">{hist.bestLocation}</strong>
                          </p>
                          <p className="text-[10.5px] text-slate-400 leading-normal">
                            Bobot: <span className="font-mono text-slate-350">{hist.weightsSummary}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            onClick={() => handleUseHistory(hist)}
                            className="px-3.5 py-2 cursor-pointer bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10.5px] rounded-lg active:scale-95 transition-all flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Gunakan Ulang</span>
                          </button>
                          <button
                            onClick={() => handleDeleteHistory(hist.id)}
                            className="p-2 cursor-pointer bg-red-500/10 text-red-400 hover:bg-red-400 hover:text-white rounded-lg active:scale-95 transition-all"
                            title="Hapus Catatan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}


              {/* --- EXPORT LAPORAN TABVIEW --- */}
              {activeTab === "export" && (
                <div className="space-y-6">
                  {/* Warning and explanation widgets */}
                  <div className={`p-5 rounded-2xl ${theme.card} flex flex-wrap items-center justify-between gap-4`}>
                    <div>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Export Hasil Keputusan</h3>
                      <p className="text-slate-400 text-xs">
                        Siapkan draf dokumen tinjauan rekomendasi tata letak Bank Sampah untuk diserahkan ke perangkat desa Purwosari.
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          showToast("Mengekspor laporan ke dokumen excel...", "success");
                        }}
                        className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-slate-700 hover:text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Download Excel</span>
                      </button>
                      <button
                        onClick={() => {
                          showToast("Sedang mencetak dokumen lapor...", "info");
                          window.print();
                        }}
                        className="px-4 py-2.5 cursor-pointer bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 font-extrabold"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Print Dokumen</span>
                      </button>
                    </div>
                  </div>

                  {/* High Quality Gov Style appraisal document container */}
                  <div className="bg-white text-slate-900 rounded-3xl p-6 md:p-8 space-y-6 border border-slate-300 shadow-xl max-w-4xl mx-auto printable-document">
                    
                    {/* Header Garuda / Gov Mockup emblem */}
                    <div className="text-center pb-5 border-b-2 border-double border-slate-400">
                      <h2 className="text-lg font-extrabold uppercase tracking-wide tracking-tight">PEMERINTAH KABUPATEN BANYUMAS</h2>
                      <h3 className="text-sm font-black uppercase leading-tight">KOMPLEKS KANTOR KEPALA DESA PURWOSARI</h3>
                      <p className="text-[10px] text-slate-500 italic mt-1 font-medium">Jl. Kamboja No. 12, Purwosari, Kec. Baturraden - Kode Pos 53151</p>
                    </div>

                    {/* Report title and meta */}
                    <div className="text-center">
                      <h4 className="text-xs font-bold uppercase underline">LAPORAN REKOMENDASI PENILAIAN LOKASI BANK SAMPAH</h4>
                      <p className="text-[10px] text-slate-650 mt-1">Nomor Dokumen: 400.12/SPK-SMART/V/2026</p>
                    </div>

                    {/* Metadata Section mapping */}
                    <div className="grid grid-cols-2 gap-4 text-[10.5px] border-b border-slate-300 pb-4">
                      <div>
                        <p className="text-slate-500 leading-normal">Materi Evaluasi: <strong className="text-slate-900">Tata Letak Bank Sampah Terpadu</strong></p>
                        <p className="text-slate-500 leading-normal mt-1">Pembuat Kajian: <strong className="text-slate-900">{currentUser?.name}</strong></p>
                        <p className="text-slate-500 leading-normal mt-1">Jabatan Struktur: <strong className="text-slate-900">{currentUser?.role}</strong></p>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-500 leading-normal">Tanggal Evaluasi: <strong className="text-slate-900">24 Mei 2026</strong></p>
                        <p className="text-slate-500 leading-normal mt-1">Metodologi: <strong className="text-slate-900">Multi-Kriteria SMART Realtime</strong></p>
                      </div>
                    </div>

                    {/* Weights config */}
                    <div>
                      <h5 className="text-[11px] font-bold text-slate-900 uppercase tracking-wide mb-2">I. Konfigurasi Parameter Kriteria Penilai</h5>
                      <table className="w-full text-left text-[10px] border border-slate-300">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-900">
                            <th className="p-2 border-r border-slate-300">Kode</th>
                            <th className="p-2 border-r border-slate-300">Nama Indikator</th>
                            <th className="p-2 border-r border-slate-300">Tipe Parameter</th>
                            <th className="p-2 text-right">Bobot Kontribusi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {criterias.map((c) => (
                            <tr key={c.code} className="text-slate-700">
                              <td className="p-2 border-r border-slate-300 font-extrabold">{c.code}</td>
                              <td className="p-2 border-r border-slate-300 font-medium">{c.name}</td>
                              <td className="p-2 border-r border-slate-300">{c.type}</td>
                              <td className="p-2 text-right font-semibold">{c.weight}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Results table */}
                    <div>
                      <h5 className="text-[11px] font-bold text-slate-900 uppercase tracking-wide mb-2">II. Peringkat Kelayakan Alternatif Terpilih</h5>
                      <table className="w-full text-left text-[10px] border border-slate-300">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-900">
                            <th className="p-2 border-r border-slate-300 text-center">No Peringkat</th>
                            <th className="p-2 border-r border-slate-300">Nama Kandidat Area</th>
                            <th className="p-2 border-r border-slate-300">Letak Geografis / Alamat</th>
                            <th className="p-2 text-right">Skor Kelayakan SMART</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {dynamicResults.map((alt, index) => (
                            <tr key={alt.code} className="text-slate-800">
                              <td className="p-2 border-r border-slate-300 text-center font-bold">#{index + 1}</td>
                              <td className="p-2 border-r border-slate-300 font-bold">{alt.name} ({alt.code})</td>
                              <td className="p-2 border-r border-slate-300">{alt.address}</td>
                              <td className="p-2 text-right font-mono font-black text-slate-900">{alt.totalScore}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Recommendation details */}
                    <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-250">
                      <h5 className="text-[11px] font-bold text-emerald-900 uppercase mb-1">REKOMENDASI DEWAN TATA RUANG</h5>
                      <p className="text-[10.5px] text-emerald-800 leading-relaxed font-medium">
                        Berdasarkan integrasi matriks SMART, area <strong className="font-extrabold text-emerald-950">{bestAlternative?.name} ({bestAlternative?.code})</strong> diusulkan menjadi prioritas tapak utama pembangunan Bank Sampah Desa Purwosari. Kawasan ini dinilai memiliki rasio sosiogeografis yang paling bersesuaian dengan tuntutan kebutuhan desa.
                      </p>
                    </div>

                    {/* Signatures footer */}
                    <div className="pt-8 grid grid-cols-2 gap-8 text-[11px]">
                      <div className="text-center font-semibold">
                        <p>Kajian Disusun Oleh</p>
                        <p className="mt-12 underline font-extrabold uppercase">{currentUser?.name}</p>
                        <p className="text-[9px] text-slate-500 font-medium">{currentUser?.role} Desa Purwosari</p>
                      </div>
                      <div className="text-center font-semibold">
                        <p>Kades Purwosari / Pengesah</p>
                        <p className="mt-12 underline font-extrabold uppercase">Kepala Desa Purwosari</p>
                        <p className="text-[9px] text-slate-500 font-bold">Kecamatan Baturraden</p>
                      </div>
                    </div>

                  </div>
                </div>
              )}

            </main>

            {/* APP FOOTER INFORMATION BAR */}
            <footer className={`p-4 border-t text-center text-[10px] tracking-wide ${theme.border} ${theme.textMuted} bg-[#0c1424]/20`}>
              <div>
                © 2026 Sistem Keputusan Bank Sampah Purwosari. Didukung metode Multi-Kriteria SMART.
              </div>
            </footer>

          </div>

          {/* DETAIL MODAL PANEL COMPONENT FOR SPECIFIC ALTERNATIVES */}
          <AnimatePresence>
            {selectedAltModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                {/* modal backdrop blur */}
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setSelectedAltModal(null)} />
                
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 15 }}
                  className="bg-slate-900 border border-slate-700/80 p-6 rounded-3xl max-w-lg w-full relative z-10 shadow-2xl"
                >
                  <div className="flex items-start justify-between pb-3 border-b border-slate-800 mb-4">
                    <div>
                      <span className="px-2.5 py-0.5 text-[9px] font-extrabold bg-slate-800 text-slate-200 rounded-lg">{selectedAltModal.code}</span>
                      <h4 className="text-sm font-bold text-white mt-1">{selectedAltModal.name}</h4>
                    </div>
                    <button
                      onClick={() => setSelectedAltModal(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Lokasi & Alamat Alamat</span>
                      <p className="text-[11.5px] text-slate-200 font-semibold mt-1 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-emerald-400" />
                        {selectedAltModal.address}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Deskripsi Analisa Wilayah</span>
                      <p className="text-[11.5px] text-slate-350 leading-relaxed mt-1 font-medium italic">
                        "{selectedAltModal.description || 'Lokasi strategis dengan kontribusi pemilahan yang menguntungkan perwujudan smart village.'}"
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Skor Kriteria Mentah</span>
                      <div className="grid grid-cols-5 gap-3 mt-2">
                        {criterias.map((c) => (
                          <div key={c.code} className="p-2 rounded-xl bg-slate-950 border border-slate-850 text-center">
                            <span className="text-[9px] font-bold text-slate-500 block">{c.code}</span>
                            <span className="text-xs font-black text-emerald-400 block mt-1">{selectedAltModal.scores[c.code] || 0}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Display utilities mapped 0.0 to 1.0 */}
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Utility Index SMART (0.00 - 1.00)</span>
                      <div className="space-y-1.5 mt-2">
                        {criterias.map((c) => {
                          const utilVal = selectedAltModal.utilities?.[c.code] ?? 1.0;
                          return (
                            <div key={c.code} className="flex items-center justify-between text-[11px] p-2 rounded-lg bg-slate-950/60 border border-slate-850">
                              <span className="font-semibold text-slate-300">{c.code} - {c.name}</span>
                              <span className="font-mono text-emerald-400 font-extrabold">{utilVal.toFixed(3)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border border-emerald-500/20 flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-slate-100">Peringkat Kelayakan SMART</span>
                      <div className="text-right">
                        <span className="text-sm font-black text-emerald-400 block">{selectedAltModal.totalScore}</span>
                        <span className="text-[9px] font-bold text-slate-400">RANK #{selectedAltModal.rank} DARI 5</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800 text-right">
                    <button
                      onClick={() => setSelectedAltModal(null)}
                      className="px-4 py-2 cursor-pointer text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-xl"
                    >
                      Tutup Detail
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

        </div>
      )}

    </div>
  );
}
