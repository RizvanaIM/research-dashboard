/**
 * Rule-based recommendation engine (frontend only)
 */

document.addEventListener('DOMContentLoaded', () => {
  initRecommendationsPage();
});

function initRecommendationsPage() {
  const emptyEl = document.getElementById('rec-empty');
  const contentEl = document.getElementById('rec-content');

  if (!ResearchData.hasDataset()) {
    if (emptyEl) emptyEl.style.display = 'block';
    if (contentEl) contentEl.style.display = 'none';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (contentEl) contentEl.style.display = '';

  const agg = ResearchData.computeAggregates();
  const recs = generateRecommendations(agg);
  renderRecommendations(recs);
}

function renderRecommendations(recs) {
  const container = document.getElementById('rec-dynamic');
  if (!container) return;

  const byCategory = {};
  recs.forEach((r) => {
    if (!byCategory[r.category]) byCategory[r.category] = [];
    byCategory[r.category].push(r);
  });

  let html = '';
  Object.entries(byCategory).forEach(([category, items]) => {
    html += `<h2 class="section-title">${category}</h2>`;
    html += '<p class="section-subtitle">Generated from uploaded survey metrics using rule-based thresholds.</p>';
    html += '<div class="grid grid-3 mb-32">';
    items.forEach((r) => {
      html += `
        <div class="card rec-card">
          <span class="rec-tag">${r.tag}</span>
          <div class="rec-icon">${r.icon}</div>
          <h3>${r.title}</h3>
          <p class="card-text">${r.text}</p>
        </div>`;
    });
    html += '</div>';
  });

  container.innerHTML = html;
}
