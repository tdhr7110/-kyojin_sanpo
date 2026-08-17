/**
 * testmode.js — 開発・バランス調整用の TEST MODE
 * gameState / gameConfig / regionData / specialtyData を直接いじれるパネル。
 * 通常プレイのロジック(game.js)は一切変更せず、そこに渡す値やデータを外側から書き換えるだけ。
 */

const TestMode = {
  // advance() が読む一度きりの上書き値（使用後は自動でクリアされる）
  overrides: {
    specialtyName: null, // 次の進撃で強制的に食べさせる名産
    distanceKm: null, // 次の進撃の移動距離を直接指定
    forceNoEvent: false, // 名産イベントを発生させない（チェックボックス、持続）
    forceEvent: false, // 名産候補が無くても強制的にイベントを起こす（チェックボックス、持続）
  },

  clearOneShotOverrides() {
    this.overrides.specialtyName = null;
    this.overrides.distanceKm = null;
  },
};

function regionOptionsHtml(selectedId) {
  return regionData
    .filter((r) => r.id !== "tokyo")
    .map((r) => `<option value="${r.id}" ${r.id === selectedId ? "selected" : ""}>${r.name}</option>`)
    .join("");
}

function allSpecialtyOptionsHtml() {
  let html = '<option value="">指定なし（通常抽選）</option>';
  for (const region of regionData) {
    const list = specialtyData[region.id] || [];
    if (!list.length) continue;
    html += `<optgroup label="${region.name}">`;
    html += list.map((s) => `<option value="${s.name}">${s.name}（+${s.growthPoints}）</option>`).join("");
    html += `</optgroup>`;
  }
  return html;
}

function bindTestModeUI() {
  const $ = (id) => document.getElementById(id);

  const modal = $("testmode-modal");
  $("testmode-btn").addEventListener("click", () => {
    refreshTestModeFields();
    modal.classList.remove("hidden");
  });
  $("testmode-close-btn").addEventListener("click", () => modal.classList.add("hidden"));

  $("tm-region-select").innerHTML = regionOptionsHtml();
  $("tm-specialty-select").innerHTML = allSpecialtyOptionsHtml();
  $("tm-specialty-edit-region").innerHTML = regionOptionsHtml();
  $("tm-specialty-edit-region").addEventListener("change", refreshSpecialtyEditOptions);
  refreshSpecialtyEditOptions();

  // --- 状態を一括反映 ---
  $("tm-apply-state-btn").addEventListener("click", () => {
    const st = State.state;
    const cfg = State.config;

    st.totalSteps = Math.max(0, Math.floor(Number($("tm-total-steps").value) || 0));
    st.playDays = Math.max(0, Math.floor(Number($("tm-play-days").value) || 0));
    st.totalDistanceKm = Math.max(0, Number($("tm-total-distance").value) || 0);
    st.growthPoints = Math.max(0, Number($("tm-growth-points").value) || 0);
    st.totalDamageYen = Math.max(0, Number($("tm-total-damage").value) || 0);

    const heightInput = Math.max(1, Number($("tm-height").value) || cfg.heightStages[0]);
    let closestIdx = 0;
    let closestDiff = Infinity;
    cfg.heightStages.forEach((h, i) => {
      const diff = Math.abs(h - heightInput);
      if (diff < closestDiff) {
        closestDiff = diff;
        closestIdx = i;
      }
    });
    st.heightStageIndex = closestIdx;
    st.height = cfg.heightStages[closestIdx];

    cfg.strideCoefficient = Math.max(0.01, Number($("tm-stride-coef").value) || cfg.strideCoefficient);
    cfg.damage.buildingCoefficient = Number($("tm-building-coef").value) || 0;
    cfg.damage.vehicleCoefficient = Number($("tm-vehicle-coef").value) || 0;
    cfg.damage.yenCoefficient = Number($("tm-yen-coef").value) || 0;
    cfg.damage.buildingMultiplier = Number($("tm-building-mult").value) || 0;
    cfg.damage.vehicleMultiplier = Number($("tm-vehicle-mult").value) || 0;
    cfg.damage.yenMultiplier = Number($("tm-yen-mult").value) || 0;

    const thresholdInput = $("tm-next-threshold").value;
    if (thresholdInput !== "" && st.heightStageIndex < cfg.heightStages.length - 1) {
      cfg.growthThresholds[st.heightStageIndex] = Math.max(1, Math.floor(Number(thresholdInput)));
    }

    State.save();
    UI.renderMain();
    refreshTestModeFields();
    alert("反映しました");
  });

  // --- 進撃系 ---
  $("tm-force-region-btn").addEventListener("click", () => {
    const region = regionData.find((r) => r.id === $("tm-region-select").value);
    if (!region) return;
    State.state.totalDistanceKm = Math.max(State.state.totalDistanceKm, region.cumulativeDistanceKm);
    const idx = regionData.indexOf(region);
    for (let i = 1; i <= idx; i++) {
      const id = regionData[i].id;
      if (!State.state.visitedRegionIds.includes(id)) State.state.visitedRegionIds.push(id);
    }
    State.save();
    UI.renderMain();
    refreshTestModeFields();
  });

  $("tm-force-distance-btn").addEventListener("click", () => {
    const v = Number($("tm-force-distance-value").value);
    TestMode.overrides.distanceKm = isNaN(v) ? null : Math.max(0, v);
    alert("次回の進撃1回だけ、移動距離が " + TestMode.overrides.distanceKm + "km に固定されます");
  });

  $("tm-unlock-all-btn").addEventListener("click", () => {
    State.state.visitedRegionIds = regionData.filter((r) => r.id !== "tokyo").map((r) => r.id);
    State.save();
    refreshTestModeFields();
    UI.renderMain();
  });

  $("tm-reset-visited-btn").addEventListener("click", () => {
    State.state.visitedRegionIds = [];
    State.save();
    refreshTestModeFields();
  });

  // --- 名産系 ---
  $("tm-force-specialty-btn").addEventListener("click", () => {
    TestMode.overrides.specialtyName = $("tm-specialty-select").value || null;
    alert(
      TestMode.overrides.specialtyName
        ? `次の進撃1回だけ「${TestMode.overrides.specialtyName}」を強制的に発生させます`
        : "強制指定を解除しました"
    );
  });

  $("tm-force-no-event").addEventListener("change", (e) => {
    TestMode.overrides.forceNoEvent = e.target.checked;
  });
  $("tm-force-event").addEventListener("change", (e) => {
    TestMode.overrides.forceEvent = e.target.checked;
  });

  $("tm-apply-specialty-edit-btn").addEventListener("click", () => {
    const regionId = $("tm-specialty-edit-region").value;
    const list = specialtyData[regionId] || [];
    const specialty = list[Number($("tm-specialty-edit-index").value)];
    if (!specialty) return;
    const points = Number($("tm-specialty-edit-points").value);
    const prob = Number($("tm-specialty-edit-prob").value);
    if (!isNaN(points)) specialty.growthPoints = Math.max(0, points);
    if (!isNaN(prob)) specialty.probability = Math.max(0, prob);
    $("tm-specialty-select").innerHTML = allSpecialtyOptionsHtml();
    alert(`${specialty.name} を更新しました（成長P:${specialty.growthPoints} / 出現重み:${specialty.probability}）`);
  });

  $("tm-eat-all-btn").addEventListener("click", () => {
    for (const region of regionData) {
      const list = specialtyData[region.id] || [];
      for (const s of list) {
        State.state.eatenSpecialties.push({
          regionId: region.id,
          regionName: region.name,
          name: s.name,
          rarity: s.rarity,
          date: todayStr(),
        });
      }
      if (region.id !== "tokyo" && !State.state.visitedRegionIds.includes(region.id)) {
        State.state.visitedRegionIds.push(region.id);
      }
    }
    State.save();
    refreshTestModeFields();
  });

  $("tm-reset-eaten-btn").addEventListener("click", () => {
    State.state.eatenSpecialties = [];
    State.save();
    refreshTestModeFields();
  });

  // --- サイズアップ強制実行 ---
  $("tm-force-levelup-btn").addEventListener("click", () => {
    const cfg = State.config;
    const st = State.state;
    if (st.heightStageIndex >= cfg.heightStages.length - 1) {
      alert("既に最大サイズです");
      return;
    }
    st.growthPoints = cfg.growthThresholds[st.heightStageIndex];
    const result = Game.applyGrowth();
    State.save();
    UI.renderMain();
    refreshTestModeFields();
    alert(`サイズアップ！ ${result.oldHeight}m → ${result.newHeight}m`);
  });

  // --- セーブ関連 ---
  $("tm-save-btn").addEventListener("click", () => {
    State.save();
    alert("保存しました");
  });
  $("tm-load-btn").addEventListener("click", () => {
    State.load();
    UI.renderMain();
    refreshTestModeFields();
    alert("読み込みました");
  });
  $("tm-reset-all-btn").addEventListener("click", () => {
    if (!confirm("全データをリセットします。よろしいですか？")) return;
    State.resetAll();
    UI.renderMain();
    refreshTestModeFields();
    UI.switchScreen("main");
    modal.classList.add("hidden");
  });
  $("tm-gen-test-data-btn").addEventListener("click", () => {
    generateTestData();
    UI.renderMain();
    refreshTestModeFields();
    alert("テスト用データを生成しました");
  });

  // --- プリセット ---
  $("preset-init-btn").addEventListener("click", () => {
    if (!confirm("初期状態に戻します。よろしいですか？")) return;
    State.resetAll();
    UI.renderMain();
    refreshTestModeFields();
    modal.classList.add("hidden");
    UI.switchScreen("main");
  });

  $("preset-5000-btn").addEventListener("click", () => {
    modal.classList.add("hidden");
    UI.switchScreen("main");
    $("steps-input").value = 5000;
    UI.doAdvance(5000);
  });

  $("preset-10000-btn").addEventListener("click", () => {
    modal.classList.add("hidden");
    UI.switchScreen("main");
    $("steps-input").value = 10000;
    UI.doAdvance(10000);
  });

  $("preset-giant100-btn").addEventListener("click", () => {
    setGiantHeightExact(100);
    UI.renderMain();
    refreshTestModeFields();
  });

  $("preset-giant500-btn").addEventListener("click", () => {
    setGiantHeightExact(500);
    UI.renderMain();
    refreshTestModeFields();
  });

  $("preset-about-to-levelup-btn").addEventListener("click", () => {
    const cfg = State.config;
    const st = State.state;
    if (st.heightStageIndex >= cfg.heightStages.length - 1) {
      alert("既に最大サイズです");
      return;
    }
    st.growthPoints = cfg.growthThresholds[st.heightStageIndex] - 1;
    State.save();
    refreshTestModeFields();
    alert("次に名産を1つ食べると必ずサイズアップします");
  });

  $("preset-unlock-all-btn").addEventListener("click", () => {
    State.state.visitedRegionIds = regionData.filter((r) => r.id !== "tokyo").map((r) => r.id);
    State.save();
    refreshTestModeFields();
  });

  $("preset-huge-damage-btn").addEventListener("click", () => {
    State.config.damage.buildingMultiplier = 50;
    State.config.damage.vehicleMultiplier = 50;
    State.config.damage.yenMultiplier = 50;
    State.save();
    refreshTestModeFields();
    modal.classList.add("hidden");
    UI.switchScreen("main");
    $("steps-input").value = 10000;
    UI.doAdvance(10000);
  });
}

function setGiantHeightExact(height) {
  const cfg = State.config;
  const st = State.state;
  const idx = cfg.heightStages.indexOf(height);
  st.heightStageIndex = idx >= 0 ? idx : st.heightStageIndex;
  st.height = height;
  st.growthPoints = 0;
  State.save();
}

function refreshSpecialtyEditOptions() {
  const $ = (id) => document.getElementById(id);
  const regionId = $("tm-specialty-edit-region").value;
  const list = specialtyData[regionId] || [];
  $("tm-specialty-edit-index").innerHTML = list
    .map((s, i) => `<option value="${i}">${s.name}</option>`)
    .join("");
  if (list.length) {
    $("tm-specialty-edit-points").value = list[0].growthPoints;
    $("tm-specialty-edit-prob").value = list[0].probability;
  }
  $("tm-specialty-edit-index").onchange = () => {
    const s = list[Number($("tm-specialty-edit-index").value)];
    if (s) {
      $("tm-specialty-edit-points").value = s.growthPoints;
      $("tm-specialty-edit-prob").value = s.probability;
    }
  };
}

function refreshTestModeFields() {
  const $ = (id) => document.getElementById(id);
  const st = State.state;
  const cfg = State.config;

  $("tm-total-steps").value = st.totalSteps;
  $("tm-play-days").value = st.playDays;
  $("tm-total-distance").value = Math.round(st.totalDistanceKm * 10) / 10;
  $("tm-height").value = st.height;
  $("tm-growth-points").value = st.growthPoints;
  $("tm-total-damage").value = st.totalDamageYen;
  $("tm-stride-coef").value = cfg.strideCoefficient;
  $("tm-building-coef").value = cfg.damage.buildingCoefficient;
  $("tm-vehicle-coef").value = cfg.damage.vehicleCoefficient;
  $("tm-yen-coef").value = cfg.damage.yenCoefficient;
  $("tm-building-mult").value = cfg.damage.buildingMultiplier;
  $("tm-vehicle-mult").value = cfg.damage.vehicleMultiplier;
  $("tm-yen-mult").value = cfg.damage.yenMultiplier;
  $("tm-next-threshold").value =
    st.heightStageIndex < cfg.heightStages.length - 1 ? cfg.growthThresholds[st.heightStageIndex] : "";
  $("tm-next-threshold").disabled = st.heightStageIndex >= cfg.heightStages.length - 1;
}

function generateTestData() {
  State.resetAll();
  const st = State.state;
  const days = 5 + Math.floor(Math.random() * 5);
  for (let i = 0; i < days; i++) {
    const steps = 2000 + Math.floor(Math.random() * 10000);
    Game.advance(steps);
  }
}
