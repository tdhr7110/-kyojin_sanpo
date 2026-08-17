/**
 * state.js — セーブデータ（gameState）と実行時設定（gameConfig）の管理
 * localStorage の読み書きをここに集約する。
 */

const STORAGE_KEY_STATE = "kyojinSanpo.state.v1";
const STORAGE_KEY_CONFIG = "kyojinSanpo.config.v1";

function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function createDefaultState() {
  return {
    playDays: 0,
    totalSteps: 0,
    totalDistanceKm: 0, // 巨人の累計移動距離（進撃ルート上の現在地点でもある）
    height: defaultGameConfig.heightStages[0],
    heightStageIndex: 0,
    growthPoints: 0,
    totalDamageYen: 0, // 億円単位
    totalBuildingDamage: 0,
    totalVehicleDamage: 0,
    visitedRegionIds: [],
    eatenSpecialties: [],
    history: [],
  };
}

function createDefaultConfig() {
  // defaultGameConfig のディープコピーを返す（実行時に書き換えても data.js 側は汚さない）
  return JSON.parse(JSON.stringify(defaultGameConfig));
}

const State = {
  state: createDefaultState(),
  config: createDefaultConfig(),

  load() {
    try {
      const rawState = localStorage.getItem(STORAGE_KEY_STATE);
      this.state = rawState ? { ...createDefaultState(), ...JSON.parse(rawState) } : createDefaultState();
    } catch (e) {
      this.state = createDefaultState();
    }
    try {
      const rawConfig = localStorage.getItem(STORAGE_KEY_CONFIG);
      this.config = rawConfig ? mergeConfig(createDefaultConfig(), JSON.parse(rawConfig)) : createDefaultConfig();
    } catch (e) {
      this.config = createDefaultConfig();
    }
  },

  save() {
    localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(this.state));
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(this.config));
  },

  resetAll() {
    localStorage.removeItem(STORAGE_KEY_STATE);
    localStorage.removeItem(STORAGE_KEY_CONFIG);
    this.state = createDefaultState();
    this.config = createDefaultConfig();
    this.save();
  },
};

function mergeConfig(base, saved) {
  return {
    ...base,
    ...saved,
    damage: { ...base.damage, ...(saved.damage || {}) },
  };
}
