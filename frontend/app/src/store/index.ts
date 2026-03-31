import { create } from 'zustand';

export interface Ingredient {
  name: string;
  ingredient_type: string;
  in_database: boolean;
  category?: string;
  risk_level?: string;
  description?: string;
  adi_value?: number;
  function?: string;
  risk_description?: string;
}

export interface ScanResult {
  image_id: string;
  ocr_text: string;
  ingredients: string[];
  additives: Ingredient[];
  unrecognized: string[];
}

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  grade: 'A' | 'B' | 'C' | 'D';
  scanDate: string;
  scanResult?: ScanResult;
}

export interface HealthModel {
  id: string;
  name: string;
  avatar: string;
  dailyCalories: number;
  isActive: boolean;
}

export interface DailyIntake {
  sugar: { current: number; max: number };
  sodium: { current: number; max: number };
  fat: { current: number; max: number };
  additives: { current: number; max: number };
}

interface AppState {
  currentModel: HealthModel | null;
  models: HealthModel[];
  dailyIntake: DailyIntake;
  recentScans: FoodItem[];
  currentScanResult: ScanResult | null;
  isLoading: boolean;
  loadingText: string;
  
  setCurrentModel: (model: HealthModel) => void;
  addModel: (model: HealthModel) => void;
  updateDailyIntake: (intake: Partial<DailyIntake>) => void;
  addRecentScan: (item: FoodItem) => void;
  setCurrentScanResult: (result: ScanResult | null) => void;
  setLoading: (loading: boolean, text?: string) => void;
}

const defaultIntake: DailyIntake = {
  sugar: { current: 45, max: 50 },
  sodium: { current: 1800, max: 2000 },
  fat: { current: 35, max: 65 },
  additives: { current: 35, max: 100 },
};

const defaultModels: HealthModel[] = [
  { id: '1', name: '成人男性', avatar: '👨', dailyCalories: 2500, isActive: true },
  { id: '2', name: '成人女性', avatar: '👩', dailyCalories: 2000, isActive: false },
  { id: '3', name: '儿童', avatar: '👦', dailyCalories: 1600, isActive: false },
];

export const useAppStore = create<AppState>((set) => ({
  currentModel: defaultModels[0],
  models: defaultModels,
  dailyIntake: defaultIntake,
  recentScans: [],
  currentScanResult: null,
  isLoading: false,
  loadingText: 'AI 正在分析...',

  setCurrentModel: (model) =>
    set((state) => ({
      currentModel: model,
      models: state.models.map((m) => ({
        ...m,
        isActive: m.id === model.id,
      })),
    })),

  addModel: (model) =>
    set((state) => ({
      models: [...state.models, model],
    })),

  updateDailyIntake: (intake) =>
    set((state) => ({
      dailyIntake: { ...state.dailyIntake, ...intake },
    })),

  addRecentScan: (item) =>
    set((state) => ({
      recentScans: [item, ...state.recentScans].slice(0, 20),
    })),

  setCurrentScanResult: (result) => set({ currentScanResult: result }),

  setLoading: (loading, text = 'AI 正在分析...') =>
    set({ isLoading: loading, loadingText: text }),
}));
