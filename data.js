/**
 * data.js — マスターデータ定義
 * 巨人の成長テーブル・進撃ルート・名産品・被害計算の係数など、
 * ゲームバランスに関わる数値はすべてこのファイルにまとめてある。
 * UI/ロジックのコードとは分離しているので、数値調整はここだけ触れば良い。
 */

// ------------------------------------------------------------
// ゲーム設定（デフォルト値）。テストモードで実行時に上書きされる。
// ------------------------------------------------------------
const defaultGameConfig = {
  // 巨人の成長段階（身長・m）。何段階でも増減してよい。
  heightStages: [10, 15, 25, 40, 60, 100, 150, 250, 500],

  // heightStages[i] → heightStages[i+1] へサイズアップするのに必要な成長ポイント
  // 長さは heightStages.length - 1
  growthThresholds: [200, 400, 700, 1200, 2000, 3500, 6000, 10000],

  // 歩幅係数：歩幅(m) = 身長(m) × strideCoefficient
  strideCoefficient: 0.6,

  // 被害計算の係数。被害量 = 移動距離(km) × 身長(m) × 係数 × 地域係数 × 倍率
  damage: {
    buildingCoefficient: 4,     // 建物被害（棟）
    vehicleCoefficient: 12,     // 車両被害（台）
    yenCoefficient: 0.9,        // 被害額（億円）
    buildingMultiplier: 1.0,
    vehicleMultiplier: 1.0,
    yenMultiplier: 1.0,
  },
};

// ------------------------------------------------------------
// 進撃ルート（東京固定スタート）
// cumulativeDistanceKm: 東京からの累積距離。この距離に到達すると当該地域圏内とみなす。
// damageCoefficient: 地域ごとの被害倍率（都市部ほど高くする、など）
// ------------------------------------------------------------
const regionData = [
  { id: "tokyo", name: "東京", cumulativeDistanceKm: 0, damageCoefficient: 1.0 },
  { id: "kanagawa", name: "神奈川", cumulativeDistanceKm: 40, damageCoefficient: 1.0 },
  { id: "shizuoka", name: "静岡", cumulativeDistanceKm: 180, damageCoefficient: 1.05 },
  { id: "aichi", name: "愛知", cumulativeDistanceKm: 320, damageCoefficient: 1.1 },
  { id: "kyoto", name: "京都", cumulativeDistanceKm: 450, damageCoefficient: 1.15 },
  { id: "osaka", name: "大阪", cumulativeDistanceKm: 500, damageCoefficient: 1.2 },
  { id: "okayama", name: "岡山", cumulativeDistanceKm: 650, damageCoefficient: 1.15 },
  { id: "hiroshima", name: "広島", cumulativeDistanceKm: 780, damageCoefficient: 1.2 },
  { id: "yamaguchi", name: "山口", cumulativeDistanceKm: 900, damageCoefficient: 1.15 },
  { id: "fukuoka", name: "福岡", cumulativeDistanceKm: 1050, damageCoefficient: 1.25 },
];

// ------------------------------------------------------------
// 名産データ（地域データとは分離。regionId をキーに紐付ける）
// growthPoints: 成長ポイント / rarity: 表示用レア度 / probability: 出現重み
// ------------------------------------------------------------
const specialtyData = {
  tokyo: [],
  kanagawa: [
    { name: "崎陽軒のシウマイ", growthPoints: 150, rarity: "common", probability: 0.55 },
    { name: "鎌倉野菜", growthPoints: 130, rarity: "common", probability: 0.3 },
    { name: "湘南しらす", growthPoints: 300, rarity: "rare", probability: 0.15 },
  ],
  shizuoka: [
    { name: "静岡茶", growthPoints: 180, rarity: "common", probability: 0.5 },
    { name: "うなぎパイ", growthPoints: 220, rarity: "common", probability: 0.35 },
    { name: "駿河湾の生しらす", growthPoints: 420, rarity: "rare", probability: 0.15 },
  ],
  aichi: [
    { name: "味噌カツ", growthPoints: 200, rarity: "common", probability: 0.5 },
    { name: "ひつまぶし", growthPoints: 250, rarity: "common", probability: 0.35 },
    { name: "八丁味噌", growthPoints: 450, rarity: "rare", probability: 0.15 },
  ],
  kyoto: [
    { name: "八つ橋", growthPoints: 210, rarity: "common", probability: 0.5 },
    { name: "京漬物", growthPoints: 230, rarity: "common", probability: 0.35 },
    { name: "京抹茶スイーツ", growthPoints: 480, rarity: "rare", probability: 0.15 },
  ],
  osaka: [
    { name: "たこ焼き", growthPoints: 220, rarity: "common", probability: 0.5 },
    { name: "お好み焼き", growthPoints: 240, rarity: "common", probability: 0.35 },
    { name: "551蓬莱の豚まん", growthPoints: 500, rarity: "rare", probability: 0.15 },
  ],
  okayama: [
    { name: "白桃", growthPoints: 250, rarity: "common", probability: 0.5 },
    { name: "マスカット・オブ・アレキサンドリア", growthPoints: 280, rarity: "common", probability: 0.35 },
    { name: "きびだんご", growthPoints: 520, rarity: "rare", probability: 0.15 },
  ],
  hiroshima: [
    { name: "広島風お好み焼き", growthPoints: 260, rarity: "common", probability: 0.5 },
    { name: "牡蠣", growthPoints: 290, rarity: "common", probability: 0.35 },
    { name: "もみじ饅頭", growthPoints: 540, rarity: "rare", probability: 0.15 },
  ],
  yamaguchi: [
    { name: "ふぐ", growthPoints: 300, rarity: "common", probability: 0.5 },
    { name: "瓦そば", growthPoints: 310, rarity: "common", probability: 0.35 },
    { name: "夏みかんスイーツ", growthPoints: 560, rarity: "rare", probability: 0.15 },
  ],
  fukuoka: [
    { name: "明太子", growthPoints: 320, rarity: "common", probability: 0.5 },
    { name: "豚骨ラーメン", growthPoints: 340, rarity: "common", probability: 0.35 },
    { name: "もつ鍋", growthPoints: 600, rarity: "rare", probability: 0.15 },
  ],
};
