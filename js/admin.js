/**
 * Admin panel — CSV upload, table render, dataset summary
 */

document.addEventListener('DOMContentLoaded', () => {
  if (!isAuthenticated()) return;
  renderAdminTable();
  renderAdminStats();
  initAdminCsvUpload();
  initClearDataset();
});

function renderAdminTable() {
  const tbody = document.getElementById('admin-table-body');
  const emptyMsg = document.getElementById('admin-empty-msg');
  const thead = document.getElementById('admin-table-head');

  if (!tbody) return;

  const dataset = ResearchData.getDataset();

  if (!dataset) {
    tbody.innerHTML = '';
    if (emptyMsg) emptyMsg.style.display = 'block';
    if (thead) thead.innerHTML = '<tr><th>No data</th></tr>';
    return;
  }

  if (emptyMsg) emptyMsg.style.display = 'none';

  const displayCols = pickDisplayColumns(dataset.headers);
  if (thead) {
    thead.innerHTML = '<tr>' + displayCols.map((c) => `<th>${formatColLabel(c)}</th>`).join('') + '</tr>';
  }

  const maxRows = 50;
  const rows = dataset.rows.slice(0, maxRows);

  tbody.innerHTML = rows
    .map(
      (row) =>
        '<tr>' +
        displayCols.map((c) => `<td>${escapeHtml(row[c] || '—')}</td>`).join('') +
        '</tr>'
    )
    .join('');

  if (dataset.rows.length > maxRows) {
    tbody.innerHTML += `<tr><td colspan="${displayCols.length}" style="text-align:center;color:var(--text-muted);">Showing first ${maxRows} of ${dataset.rows.length} records</td></tr>`;
  }
}

function pickDisplayColumns(headers) {
  const preferred = [
    'id', 'country', 'age', 'gender', 'smartphone', 'internet',
    'ai_tools', 'digital_literacy', 'device', 'date'
  ];
  const picked = preferred.filter((p) => headers.includes(p));
  if (picked.length >= 4) return picked;
  return headers.slice(0, Math.min(8, headers.length));
}

function formatColLabel(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function renderAdminStats() {
  const stats = ResearchData.getSummaryStats();
  setText('stat-total', stats ? stats.total : '—');
  setText('stat-lk', stats ? stats.sriLanka : '—');
  setText('stat-sg', stats ? stats.singapore : '—');
  setText('stat-updated', stats?.uploadedAt ? new Date(stats.uploadedAt).toLocaleDateString() : '—');
  setText('stat-source', stats?.fileName || 'Not uploaded');
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function initAdminCsvUpload() {
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('file-input');
  const feedback = document.getElementById('upload-feedback');

  if (!zone || !input) return;

  const processFile = (file) => {
    if (!file) return;
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (ext !== '.csv') {
      showUploadFeedback(feedback, 'Please upload a CSV file exported from Google Sheets.', false);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const { headers, rows } = ResearchData.parseCSV(e.target.result);
        ResearchData.saveDataset({
          headers,
          rows,
          uploadedAt: new Date().toISOString(),
          fileName: file.name
        });
        showUploadFeedback(feedback, `Successfully loaded ${rows.length} records from "${file.name}".`, true);
        renderAdminTable();
        renderAdminStats();
      } catch (err) {
        showUploadFeedback(feedback, err.message || 'Failed to parse CSV.', false);
      }
    };
    reader.onerror = () => showUploadFeedback(feedback, 'Could not read file.', false);
    reader.readAsText(file);
  };

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.style.borderColor = 'var(--primary)';
  });
  zone.addEventListener('dragleave', () => { zone.style.borderColor = ''; });
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.style.borderColor = '';
    processFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('change', () => processFile(input.files[0]));
}

function initClearDataset() {
  const btn = document.getElementById('clear-data-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (confirm('Clear all uploaded survey data from this browser?')) {
      ResearchData.clearDataset();
      renderAdminTable();
      renderAdminStats();
      const feedback = document.getElementById('upload-feedback');
      showUploadFeedback(feedback, 'Dataset cleared.', true);
    }
  });
}

function showUploadFeedback(el, message, success) {
  if (!el) return;
  el.textContent = message;
  el.style.color = success ? 'var(--primary)' : '#9b2c2c';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
