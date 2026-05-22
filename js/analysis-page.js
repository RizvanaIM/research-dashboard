/**
 * Comparative analysis page — dynamic from uploaded dataset
 */

document.addEventListener('DOMContentLoaded', () => {
  initAnalysisPage();
});

function initAnalysisPage() {
  const emptyEl = document.getElementById('analysis-empty');
  const contentEl = document.getElementById('analysis-content');

  if (!ResearchData.hasDataset()) {
    if (emptyEl) emptyEl.style.display = 'block';
    if (contentEl) contentEl.style.display = 'none';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (contentEl) contentEl.style.display = '';

  const agg = ResearchData.computeAggregates();
  renderCountryMetrics(agg);
  renderComparisonTable(agg);
  renderCountrySummaries(agg);
  renderInsights(agg.insights);
}

function renderCountryMetrics(agg) {
  setText('metric-lk', agg.adoptionScore.sriLanka + '%');
  setText('metric-sg', agg.adoptionScore.singapore + '%');
}

function renderComparisonTable(agg) {
  const tbody = document.getElementById('comparison-tbody');
  if (!tbody) return;

  const rows = [
    { label: 'Daily Smartphone Usage', lk: agg.smartphone.sriLanka, sg: agg.smartphone.singapore },
    { label: 'Internet Access Score', lk: agg.internet.sriLanka, sg: agg.internet.singapore },
    { label: 'AI Tool Usage Score', lk: agg.aiTools.sriLanka, sg: agg.aiTools.singapore },
    { label: 'Digital Literacy Score', lk: agg.digitalLiteracy.sriLanka, sg: agg.digitalLiteracy.singapore },
    { label: 'E-Learning Participation', lk: agg.eLearning.sriLanka, sg: agg.eLearning.singapore },
    { label: 'Online Safety Awareness', lk: agg.onlineSafety.sriLanka, sg: agg.onlineSafety.singapore },
    { label: 'Content Creation Skills', lk: agg.contentCreation.sriLanka, sg: agg.contentCreation.singapore },
    { label: 'Overall Adoption Score', lk: agg.adoptionScore.sriLanka, sg: agg.adoptionScore.singapore }
  ];

  tbody.innerHTML = rows
    .map(({ label, lk, sg }) => {
      const gap = sg - lk;
      const gapStr = (gap >= 0 ? '+' : '') + gap + '%';
      return `<tr>
        <td>${label}</td>
        <td class="highlight-cell">${lk}%</td>
        <td class="highlight-cell">${sg}%</td>
        <td>${gapStr}</td>
      </tr>`;
    })
    .join('');
}

function renderCountrySummaries(agg) {
  const sgList = document.getElementById('summary-sg');
  const lkList = document.getElementById('summary-lk');

  if (sgList) {
    sgList.innerHTML = `
      <li>Internet access score: <strong>${agg.internet.singapore}%</strong></li>
      <li>AI tool usage score: <strong>${agg.aiTools.singapore}%</strong></li>
      <li>Digital literacy score: <strong>${agg.digitalLiteracy.singapore}%</strong></li>
      <li>${agg.singaporeCount} responses in uploaded dataset</li>
    `;
  }

  if (lkList) {
    lkList.innerHTML = `
      <li>Internet access score: <strong>${agg.internet.sriLanka}%</strong></li>
      <li>AI tool usage score: <strong>${agg.aiTools.sriLanka}%</strong></li>
      <li>Digital literacy score: <strong>${agg.digitalLiteracy.sriLanka}%</strong></li>
      <li>${agg.sriLankaCount} responses in uploaded dataset</li>
    `;
  }
}

function renderInsights(insights) {
  const list = document.getElementById('insight-list');
  if (!list) return;
  list.innerHTML = insights.map((t) => `<li>${t}</li>`).join('');
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}
