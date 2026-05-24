/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Criteria {
  code: string;
  name: string;
  type: "Benefit" | "Cost";
  weight: number; // raw weight slider value (e.g. 18.2)
}

export interface Alternative {
  code: string;
  name: string;
  scores: Record<string, number>; // e.g. { C1: 5, C2: 3, ... }
  address?: string;
  lat?: number;
  lng?: number;
  description?: string;
}

export interface AlternativeResult extends Alternative {
  utilities: Record<string, number>;
  totalScore: number;
  rank: number;
}

export interface ScaleItem {
  id: string;
  score: number;
  label: string;
  range: string;
}

export interface ScaleCategory {
  id: string; // matches criteria code e.g. C1
  name: string;
  items: ScaleItem[];
}

export interface User {
  username: string;
  name: string;
  role: string;
}

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export interface SensScenario {
  code: string;
  name: string;
  description: string;
  adjustments: Record<string, number>; // relative weight offsets
}

export interface HistoryItem {
  id: string;
  date: string;
  scenarioName: string;
  bestLocation: string;
  weightsSummary: string;
}
