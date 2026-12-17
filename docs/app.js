let dashboardData = null;

const modelSelect = document.getElementById("model-select");
const samplerSelect = document.getElementById("sampler-select");
const thresholdSlider = document.getElementById("threshold-slider");
const thresholdValue = document.getElementById("threshold-value");

const themeToggle = document.getElementById("theme-toggle");

function getPlotTheme() {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  return {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: isLight ? "rgba(241,245,249,0.8)" : "rgba(15,23,42,0.6)",
    font: { color: isLight ? "#0f172a" : "#f8fafc", size: 12 },
    gridcolor: isLight ? "#cbd5e1" : "#334155",
    margin: { t: 20, r: 20, b: 45, l: 55 },
  };
}

function applyTheme(theme) {
  if (theme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
    if (themeToggle) themeToggle.textContent = "🌙 Modo Escuro";
  } else {
    document.documentElement.removeAttribute("data-theme");
    if (themeToggle) themeToggle.textContent = "☀️ Modo Claro";
  }
  localStorage.setItem("dashboard-theme", theme);
  if (dashboardData) {
    renderShap();
    updateDashboard();
  }
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    applyTheme(current === "light" ? "dark" : "light");
  });
}

applyTheme(localStorage.getItem("dashboard-theme") || "dark");

function formatPct(val) {
  return `${(val * 100).toFixed(2)}%`;
}

function updateDashboard() {
  if (!dashboardData) return;

  const model = modelSelect.value;
  const sampler = samplerSelect.value;
  const threshold = parseFloat(thresholdSlider.value);
  thresholdValue.textContent = threshold.toFixed(2);

  const key = `${model}__${sampler}`;
  const combo = dashboardData.combinations[key];
  if (!combo) return;

  const metric =
    combo.thresholds.find((t) => Math.abs(t.threshold - threshold) < 0.001) ||
    combo.thresholds[0];

  document.getElementById("kpi-recall").textContent = formatPct(metric.recall);
  document.getElementById("kpi-precision").textContent = formatPct(metric.precision);
  document.getElementById("kpi-f1").textContent = formatPct(metric.f1);
  document.getElementById("kpi-prauc").textContent = formatPct(metric.pr_auc);
  document.getElementById("kpi-rocauc").textContent = formatPct(metric.roc_auc);

  document.getElementById("cm-tn").textContent = metric.tn.toLocaleString("pt-BR");
  document.getElementById("cm-fp").textContent = metric.fp.toLocaleString("pt-BR");
  document.getElementById("cm-fn").textContent = metric.fn.toLocaleString("pt-BR");
  document.getElementById("cm-tp").textContent = metric.tp.toLocaleString("pt-BR");

  renderInsight(model, sampler, metric);

  Plotly.newPlot(
    "pr-chart",
    [
      {
        x: combo.pr_curve.recall,
        y: combo.pr_curve.precision,
        type: "scatter",
        mode: "lines",
        name: "Curva PR",
        line: { color: "#38bdf8", width: 2.5 },
      },
      {
        x: [metric.recall],
        y: [metric.precision],
        type: "scatter",
        mode: "markers",
        name: `Limiar ${threshold.toFixed(2)}`,
        marker: { color: "#ef4444", size: 11 },
      },
    ],
    {
      ...getPlotTheme(),
      xaxis: { title: "Recall", range: [0, 1.02], gridcolor: getPlotTheme().gridcolor },
      yaxis: { title: "Precisão", range: [0, 1.02], gridcolor: getPlotTheme().gridcolor },
      margin: { t: 20, r: 10, b: 70, l: 55 },
      legend: {
        orientation: "h",
        x: 0,
        xanchor: "left",
        y: -0.28,
        yanchor: "top",
        font: { size: 10 },
      },
      showlegend: true,
    },
    { responsive: true }
  );

  const fprPoint = metric.fp / (metric.fp + metric.tn || 1);
  Plotly.newPlot(
    "roc-chart",
    [
      {
        x: combo.roc_curve.fpr,
        y: combo.roc_curve.tpr,
        type: "scatter",
        mode: "lines",
        name: "Curva ROC",
        line: { color: "#10b981", width: 2.5 },
      },
      {
        x: [fprPoint],
        y: [metric.recall],
        type: "scatter",
        mode: "markers",
        name: `Limiar ${threshold.toFixed(2)}`,
        marker: { color: "#ef4444", size: 11 },
      },
    ],
    {
      ...getPlotTheme(),
      xaxis: { title: "Tx. Falsos Positivos (FPR)", range: [0, 1.02], gridcolor: getPlotTheme().gridcolor },
      yaxis: { title: "Tx. Verd. Positivos (Recall)", range: [0, 1.02], gridcolor: getPlotTheme().gridcolor },
      margin: { t: 20, r: 10, b: 70, l: 55 },
      legend: {
        orientation: "h",
        x: 0,
        xanchor: "left",
        y: -0.28,
        yanchor: "top",
        font: { size: 10 },
      },
      showlegend: true,
    },
    { responsive: true }
  );
}

function renderInsight(model, sampler, metric) {
  const insightEl = document.getElementById("dynamic-insight");
  const totalFrauds = metric.tp + metric.fn;
  let tradeOffNote = "";

  if (metric.threshold <= 0.25) {
    tradeOffNote = "Limiar bem agressivo: maximiza a captura de fraudes (Recall), mas tende a gerar mais bloqueios indevidos (FP).";
  } else if (metric.threshold <= 0.45) {
    tradeOffNote = "Limiar equilibrado para fraude: captura mais anomalias que o padrão 0.50 sem explodir os falsos positivos.";
  } else {
    tradeOffNote = "Limiar conservador: reduz alarmes falsos (maior Precisão), mas deixa mais fraudes passarem (FN).";
  }

  insightEl.innerHTML =
    `Com <strong>${model}</strong> (${sampler}) no limiar <strong>${metric.threshold.toFixed(2)}</strong>, ` +
    `o modelo detectou <strong>${metric.tp} de ${totalFrauds}</strong> fraudes reais (Recall de <strong>${formatPct(metric.recall)}</strong>) ` +
    `e bloqueou <strong>${metric.fp.toLocaleString("pt-BR")}</strong> transações legítimas por engano (Precisão de <strong>${formatPct(metric.precision)}</strong>). ` +
    tradeOffNote;
}

function renderShap() {
  if (!dashboardData || !dashboardData.shap_importance) return;
  const labelEl = document.getElementById("shap-model-label");
  if (labelEl && dashboardData.shap_model) {
    labelEl.textContent = `(${dashboardData.shap_model})`;
  }
  const items = [...dashboardData.shap_importance].reverse();
  Plotly.newPlot(
    "shap-chart",
    [
      {
        x: items.map((i) => i.importance),
        y: items.map((i) => i.feature),
        type: "bar",
        orientation: "h",
        marker: { color: "#cc092f" },
      },
    ],
    {
      ...getPlotTheme(),
      xaxis: { title: "Importância Média |SHAP|", gridcolor: getPlotTheme().gridcolor },
      yaxis: { automargin: true, dtick: 1, tickfont: { size: 10 } },
    },
    { responsive: true }
  );
}

function renderRanking() {
  if (!dashboardData || !dashboardData.combinations) return;
  const tbody = document.querySelector("#ranking-table tbody");
  const rows = Object.values(dashboardData.combinations).map((combo) => {
    const m05 = combo.thresholds.find((t) => Math.abs(t.threshold - 0.5) < 0.001) || combo.thresholds[0];
    const m03 = combo.thresholds.find((t) => Math.abs(t.threshold - 0.3) < 0.001) || combo.thresholds[0];
    return {
      model: combo.model,
      sampler: combo.sampler,
      cv_ap: combo.cv_ap ?? m05.pr_auc,
      pr_auc: m05.pr_auc,
      roc_auc: m05.roc_auc,
      f1_05: m05.f1,
      rec_03: m03.recall,
      prec_03: m03.precision,
    };
  });

  rows.sort((a, b) => b.cv_ap - a.cv_ap);
  tbody.innerHTML = rows
    .map(
      (r, idx) => `
      <tr class="${idx === 0 ? "best-row" : ""}">
        <td>${r.model}${idx === 0 ? " 🏆" : ""}</td>
        <td>${r.sampler}</td>
        <td><strong>${formatPct(r.cv_ap)}</strong></td>
        <td>${formatPct(r.pr_auc)}</td>
        <td>${formatPct(r.roc_auc)}</td>
        <td>${formatPct(r.f1_05)}</td>
        <td>${formatPct(r.rec_03)}</td>
        <td>${formatPct(r.prec_03)}</td>
      </tr>`
    )
    .join("");
}

async function init() {
  const response = await fetch("data/model_results.json");
  dashboardData = await response.json();
  renderShap();
  renderRanking();
  updateDashboard();
}

modelSelect.addEventListener("change", updateDashboard);
samplerSelect.addEventListener("change", updateDashboard);
thresholdSlider.addEventListener("input", updateDashboard);

init();
