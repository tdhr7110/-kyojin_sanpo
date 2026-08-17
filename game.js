/**
 * game.js — コアゲームロジック
 * 歩幅/距離/到達地域の判定、被害計算、成長判定、名産抽選、進撃処理(advance)をまとめる。
 * UI(ui.js)からは Game.advance() を呼ぶだけで一連の処理が完結する。
 */

const Game = {
  calcStride(height) {
    return height * State.config.strideCoefficient;
  },

  maxRouteDistanceKm() {
    return regionData[regionData.length - 1].cumulativeDistanceKm;
  },

  // 位置(km)からその時点で「到達している」地域のインデックスを返す
  findRegionIndexByPosition(positionKm) {
    if (positionKm <= 0) return 0;
    for (let i = 1; i < regionData.length; i++) {
      if (positionKm <= regionData[i].cumulativeDistanceKm) return i;
    }
    return regionData.length - 1;
  },

  pickWeightedSpecialty(list) {
    const total = list.reduce((sum, item) => sum + item.probability, 0);
    if (total <= 0) return list[0];
    let r = Math.random() * total;
    for (const item of list) {
      if (r < item.probability) return item;
      r -= item.probability;
    }
    return list[list.length - 1];
  },

  calcDamage(distanceKm, height, regionDamageCoefficient) {
    const d = State.config.damage;
    const base = distanceKm * height * regionDamageCoefficient;
    return {
      buildings: Math.round(base * d.buildingCoefficient * d.buildingMultiplier),
      vehicles: Math.round(base * d.vehicleCoefficient * d.vehicleMultiplier),
      yen: Math.round(base * d.yenCoefficient * d.yenMultiplier),
    };
  },

  // 成長ポイントに応じて段階的にサイズアップさせる（一度に複数段階上がることもある）
  applyGrowth() {
    const cfg = State.config;
    const st = State.state;
    const oldHeight = st.height;
    const oldStageIndex = st.heightStageIndex;
    let leveledUp = false;

    while (
      st.heightStageIndex < cfg.heightStages.length - 1 &&
      st.growthPoints >= cfg.growthThresholds[st.heightStageIndex]
    ) {
      st.growthPoints -= cfg.growthThresholds[st.heightStageIndex];
      st.heightStageIndex += 1;
      st.height = cfg.heightStages[st.heightStageIndex];
      leveledUp = true;
    }

    return { leveledUp, oldHeight, newHeight: st.height, oldStageIndex, newStageIndex: st.heightStageIndex };
  },

  nextThreshold() {
    const cfg = State.config;
    const st = State.state;
    if (st.heightStageIndex >= cfg.heightStages.length - 1) return null; // 最大サイズ
    return cfg.growthThresholds[st.heightStageIndex];
  },

  // 1日分の進撃処理。stepsToday(今日の歩数) を受け取り、結果オブジェクトを返す。
  advance(stepsToday) {
    const cfg = State.config;
    const st = State.state;
    const ov = TestMode.overrides;

    const steps = Math.max(0, Math.floor(Number(stepsToday) || 0));
    const heightBefore = st.height;
    const stride = this.calcStride(heightBefore);

    let distanceKm = (steps * stride) / 1000;
    if (ov.distanceKm != null) distanceKm = Math.max(0, Number(ov.distanceKm));

    const maxDist = this.maxRouteDistanceKm();
    let newTotalDistanceKm = st.totalDistanceKm + distanceKm;
    let newPositionKm = Math.min(newTotalDistanceKm, maxDist);

    let currentIndex = this.findRegionIndexByPosition(newPositionKm);
    if (ov.regionId) {
      const idx = regionData.findIndex((r) => r.id === ov.regionId);
      if (idx >= 0) {
        currentIndex = idx;
        newPositionKm = regionData[idx].cumulativeDistanceKm;
        newTotalDistanceKm = Math.max(newTotalDistanceKm, newPositionKm);
      }
    }
    const currentRegion = regionData[currentIndex];
    const reachedFinal = newPositionKm >= maxDist;

    // 通過ルート（東京〜到達地点）。到達済み地域として記録する。
    const routeRegions = regionData.slice(0, currentIndex + 1);
    for (let i = 1; i <= currentIndex; i++) {
      const id = regionData[i].id;
      if (!st.visitedRegionIds.includes(id)) st.visitedRegionIds.push(id);
    }

    const damage = this.calcDamage(distanceKm, heightBefore, currentRegion.damageCoefficient);

    // 名産イベント抽選
    let specialty = null;
    if (!ov.forceNoEvent && currentRegion.id !== "tokyo") {
      const list = specialtyData[currentRegion.id] || [];
      if (list.length > 0) {
        if (ov.specialtyName) {
          specialty = list.find((s) => s.name === ov.specialtyName) || this.pickWeightedSpecialty(list);
        } else {
          specialty = this.pickWeightedSpecialty(list);
        }
      }
    }

    const growthGained = specialty ? specialty.growthPoints : 0;
    st.growthPoints += growthGained;
    const growthResult = this.applyGrowth();

    // 累計データ更新
    st.totalSteps += steps;
    st.totalDistanceKm = newTotalDistanceKm;
    st.playDays += 1;
    st.totalDamageYen += damage.yen;
    st.totalBuildingDamage += damage.buildings;
    st.totalVehicleDamage += damage.vehicles;
    if (specialty) {
      st.eatenSpecialties.push({
        regionId: currentRegion.id,
        regionName: currentRegion.name,
        name: specialty.name,
        rarity: specialty.rarity,
        date: todayStr(),
      });
    }

    const historyEntry = {
      date: todayStr(),
      steps,
      distanceKm,
      regionId: currentRegion.id,
      regionName: currentRegion.name,
      buildings: damage.buildings,
      vehicles: damage.vehicles,
      yen: damage.yen,
      specialtyName: specialty ? specialty.name : null,
      growthGained,
      heightBefore,
      heightAfter: st.height,
      leveledUp: growthResult.leveledUp,
    };
    st.history.unshift(historyEntry);
    if (st.history.length > 100) st.history.length = 100;

    TestMode.clearOneShotOverrides();
    State.save();

    return {
      steps,
      distanceKm,
      stride,
      heightBefore,
      heightAfter: st.height,
      currentRegion,
      routeRegions,
      reachedFinal,
      damage,
      specialty,
      growthGained,
      growthResult,
      totalGrowthPoints: st.growthPoints,
      nextThreshold: this.nextThreshold(),
    };
  },
};
