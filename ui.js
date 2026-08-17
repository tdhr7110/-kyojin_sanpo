/**
 * ui.js — 画面描画とイベント処理
 * メイン画面 / 結果画面 / 記録画面の3画面を切り替えて表示する。
 */

function formatInt(n) {
  return Math.round(n).toLocaleString("ja-JP");
}

function formatDistance(km) {
  const rounded = Math.round(km * 10) / 10;
  return rounded.toLocaleString("ja-JP", { maximumFractionDigits: 1 }) + "km";
}

function formatOku(oku) {
  const abs = Math.abs(oku);
  if (abs >= 10000) {
    const cho = oku / 10000;
    return cho.toLocaleString("ja-JP", { maximumFractionDigits: 2 }) + "兆円";
  }
  return formatInt(oku) + "億円";
}

function rarityLabel(rarity) {
  if (rarity === "rare") return "★レア";
  if (rarity === "superrare") return "★★超レア";
  return "通常";
}

const UI = {
  switchScreen(name) {
    document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
    document.getElementById(`screen-${name}`).classList.add("active");
    window.scrollTo(0, 0);
  },

  renderMain() {
    const st = State.state;
    document.getElementById("main-height").textContent = `${formatInt(st.height)}m`;
    document.getElementById("main-total-damage").textContent = formatOku(st.totalDamageYen);
    document.getElementById("main-play-days").textContent = `${st.playDays}日目`;
  },

  doAdvance(stepsValue) {
    const result = Game.advance(stepsValue);
    this.renderMain();
    this.showResult(result);
    this.switchScreen("result");
  },

  showResult(result) {
    const st = State.state;

    document.getElementById("result-steps").textContent = `${formatInt(result.steps)}歩`;
    document.getElementById("result-height").textContent = `${formatInt(result.heightBefore)}m`;
    document.getElementById("result-distance").textContent = formatDistance(result.distanceKm);

    const routeEl = document.getElementById("result-route");
    routeEl.innerHTML = result.routeRegions.map((r) => `<li>${r.name}</li>`).join("");

    document.getElementById("result-reached").textContent = result.currentRegion.name;
    if (result.reachedFinal) {
      document.getElementById("result-reached").textContent += "（進撃ルート踏破！）";
    }

    document.getElementById("result-buildings").textContent = `${formatInt(result.damage.buildings)}棟`;
    document.getElementById("result-vehicles").textContent = `${formatInt(result.damage.vehicles)}台`;
    document.getElementById("result-yen").textContent = formatOku(result.damage.yen);

    const eventBox = document.getElementById("result-specialty-event");
    if (result.specialty) {
      eventBox.innerHTML = `
        <p>巨人は大量に置かれた「${result.specialty.name}」を発見した！</p>
        <p>「${result.specialty.name}」を食べ尽くした！（${rarityLabel(result.specialty.rarity)}）</p>
      `;
    } else {
      eventBox.innerHTML = `<p>今日はこの土地で目立った名産に出会えなかった…</p>`;
    }

    document.getElementById("result-growth-points").textContent = `+${formatInt(result.growthGained)}`;
    const nextInfo = result.nextThreshold
      ? `（現在 ${formatInt(result.totalGrowthPoints)} / 次まで ${formatInt(result.nextThreshold)}）`
      : "（最大サイズに到達済み）";
    document.getElementById("result-growth-progress").textContent = nextInfo;

    const growthBox = document.getElementById("result-growth-change");
    if (result.growthResult.leveledUp) {
      growthBox.innerHTML = `
        <div class="levelup-badge">サイズアップ！</div>
        <div class="levelup-change">${formatInt(result.growthResult.oldHeight)}m → <span class="levelup-new">${formatInt(
        result.growthResult.newHeight
      )}m</span></div>
      `;
    } else {
      growthBox.innerHTML = `<div class="levelup-change">現在の身長 ${formatInt(result.heightAfter)}m（変化なし）</div>`;
    }
  },

  renderRecords() {
    const st = State.state;

    document.getElementById("rec-play-days").textContent = `${formatInt(st.playDays)}日`;
    document.getElementById("rec-total-steps").textContent = `${formatInt(st.totalSteps)}歩`;
    document.getElementById("rec-total-distance").textContent = formatDistance(st.totalDistanceKm);
    document.getElementById("rec-height").textContent = `${formatInt(st.height)}m`;
    document.getElementById("rec-growth-points").textContent = formatInt(st.growthPoints);
    document.getElementById("rec-total-damage").textContent = formatOku(st.totalDamageYen);
    document.getElementById("rec-total-buildings").textContent = `${formatInt(st.totalBuildingDamage)}棟`;
    document.getElementById("rec-total-vehicles").textContent = `${formatInt(st.totalVehicleDamage)}台`;

    const regionsEl = document.getElementById("rec-regions");
    regionsEl.innerHTML = regionData
      .filter((r) => r.id !== "tokyo")
      .map((r) => {
        const visited = st.visitedRegionIds.includes(r.id);
        return `<li class="${visited ? "visited" : "unvisited"}">${r.name}</li>`;
      })
      .join("");

    const specialtiesEl = document.getElementById("rec-specialties");
    if (st.eatenSpecialties.length === 0) {
      specialtiesEl.innerHTML = `<li class="empty">まだ何も食べていません</li>`;
    } else {
      specialtiesEl.innerHTML = [...st.eatenSpecialties]
        .slice(-30)
        .reverse()
        .map((s) => `<li>${s.date} ${s.regionName}：${s.name}（${rarityLabel(s.rarity)}）</li>`)
        .join("");
    }

    const historyEl = document.getElementById("rec-history");
    if (st.history.length === 0) {
      historyEl.innerHTML = `<li class="empty">まだ進撃記録がありません</li>`;
    } else {
      historyEl.innerHTML = st.history
        .map(
          (h) => `
        <li>
          <div class="history-row-1">${h.date}　${formatInt(h.steps)}歩　→　${h.regionName}${h.leveledUp ? "（サイズアップ！）" : ""}</div>
          <div class="history-row-2">距離 ${formatDistance(h.distanceKm)}／身長 ${formatInt(h.heightBefore)}m→${formatInt(
            h.heightAfter
          )}m／被害 ${formatOku(h.yen)}${h.specialtyName ? `／名産：${h.specialtyName}` : ""}</div>
        </li>`
        )
        .join("");
    }
  },
};

document.addEventListener("DOMContentLoaded", () => {
  State.load();
  UI.renderMain();
  bindTestModeUI();

  document.getElementById("steps-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = document.getElementById("steps-input").value;
    const steps = Math.max(0, Math.floor(Number(raw) || 0));
    UI.doAdvance(steps);
  });

  document.getElementById("result-back-btn").addEventListener("click", () => {
    document.getElementById("steps-input").value = "";
    UI.switchScreen("main");
  });

  document.getElementById("records-btn").addEventListener("click", () => {
    UI.renderRecords();
    UI.switchScreen("records");
  });

  document.getElementById("records-back-btn").addEventListener("click", () => {
    UI.switchScreen("main");
  });
});
