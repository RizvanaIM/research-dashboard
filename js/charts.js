/**
 * Research Dashboard - Chart.js (data from localStorage CSV upload)
 */

const chartColors = {
  sriLanka: '#1e5a9e',
  singapore: '#2d7dd2',
  sriLankaLight: 'rgba(30, 90, 158, 0.7)',
  singaporeLight: 'rgba(45, 125, 210, 0.7)',
  palette: ['#1e5a9e', '#2d7dd2', '#4a9fd4', '#7eb8e8', '#a8d4f5']
};

let chartInstances = [];

Chart.defaults.font.family = "'Poppins', sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.color = '#5a6b7d';

document.addEventListener('DOMContentLoaded', () => {
  if (typeof Chart === 'undefined') return;
  initDashboardPage();
});

function initDashboardPage() {
  const emptyEl = document.getElementById('dashboard-empty');
  const contentEl = document.getElementById('dashboard-charts');

  if (!ResearchData.hasDataset()) {
    if (emptyEl) emptyEl.style.display = 'block';
    if (contentEl) contentEl.style.display = 'none';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (contentEl) contentEl.style.display = '';

  renderAllCharts(getDashboardFilters());
  initDashboardFilters();
}

function getDashboardFilters() {
  return {
    country: document.getElementById('filter-country')?.value || 'all',
    gender: document.getElementById('filter-gender')?.value || 'all',
    age: document.getElementById('filter-age')?.value || 'all'
  };
}

function initDashboardFilters() {
  const filters = document.querySelectorAll('.filter-bar select');
  filters.forEach((select) => {
    select.addEventListener('change', () => {
      const note = document.querySelector('.filter-note');
      if (note) note.textContent = 'Filters applied to uploaded dataset.';
      destroyCharts();
      renderAllCharts(getDashboardFilters());
    });
  });
}

function destroyCharts() {
  chartInstances.forEach((c) => c.destroy());
  chartInstances = [];
}

function renderAllCharts(filters) {
  const data = ResearchData.computeAggregates(filters);

  createCountryComparisonChart(data);
  createSmartphoneChart(data);
  createInternetChart(data);
  createAiToolsChart(data);
  createDigitalLiteracyChart(data);
  createAdoptionTrendChart(data);
  createDevicePieCharts(data);
  createOnlineActivitiesChart(data);
}

function registerChart(config) {
  const chart = new Chart(config.ctx, config.options);
  chartInstances.push(chart);
  return chart;
}

function createCountryComparisonChart(data) {
  const ctx = document.getElementById('chart-country-comparison');
  if (!ctx) return;

  registerChart({
    ctx,
    options: {
      type: 'bar',
      data: {
        labels: ['Adoption Score', 'Smartphone', 'Internet', 'AI Tools', 'Digital Literacy'],
        datasets: [
          {
            label: 'Sri Lanka (%)',
            data: [
              data.adoptionScore.sriLanka,
              data.smartphone.sriLanka,
              data.internet.sriLanka,
              data.aiTools.sriLanka,
              data.digitalLiteracy.sriLanka
            ],
            backgroundColor: chartColors.sriLankaLight,
            borderColor: chartColors.sriLanka,
            borderWidth: 1,
            borderRadius: 6
          },
          {
            label: 'Singapore (%)',
            data: [
              data.adoptionScore.singapore,
              data.smartphone.singapore,
              data.internet.singapore,
              data.aiTools.singapore,
              data.digitalLiteracy.singapore
            ],
            backgroundColor: chartColors.singaporeLight,
            borderColor: chartColors.singapore,
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: getBarOptions('Overall Digital Adoption Comparison (%)', true)
    }
  });
}

function createSmartphoneChart(data) {
  const ctx = document.getElementById('chart-smartphone');
  if (!ctx) return;

  registerChart({
    ctx,
    options: {
      type: 'bar',
      data: {
        labels: data.countries,
        datasets: [{
          label: 'Smartphone Usage Score (%)',
          data: [data.smartphone.sriLanka, data.smartphone.singapore],
          backgroundColor: [chartColors.sriLanka, chartColors.singapore],
          borderRadius: 8
        }]
      },
      options: getBarOptions('Smartphone Usage Among Youth (%)')
    }
  });
}

function createInternetChart(data) {
  const ctx = document.getElementById('chart-internet');
  if (!ctx) return;

  const d = data.internetDistribution;
  registerChart({
    ctx,
    options: {
      type: 'doughnut',
      data: {
        labels: [
          'Sri Lanka — Good Access',
          'Sri Lanka — Limited',
          'Singapore — Good Access',
          'Singapore — Limited'
        ],
        datasets: [{
          data: [d.sriLankaGood, d.sriLankaLimited, d.singaporeGood, d.singaporeLimited],
          backgroundColor: [chartColors.sriLanka, '#a8c8e8', chartColors.singapore, '#c5ddf5'],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: getPieOptions('Internet Access Distribution (%)')
    }
  });
}

function createAiToolsChart(data) {
  const ctx = document.getElementById('chart-ai-tools');
  if (!ctx) return;

  registerChart({
    ctx,
    options: {
      type: 'bar',
      data: {
        labels: data.countries,
        datasets: [{
          label: 'AI Tool Usage Score (%)',
          data: [data.aiTools.sriLanka, data.aiTools.singapore],
          backgroundColor: [chartColors.sriLankaLight, chartColors.singaporeLight],
          borderColor: [chartColors.sriLanka, chartColors.singapore],
          borderWidth: 2,
          borderRadius: 8
        }]
      },
      options: getBarOptions('AI Tool Usage Comparison (%)')
    }
  });
}

function createDigitalLiteracyChart(data) {
  const ctx = document.getElementById('chart-literacy');
  if (!ctx) return;

  registerChart({
    ctx,
    options: {
      type: 'radar',
      data: {
        labels: ['Basic Skills', 'Online Safety', 'Critical Thinking', 'Content Creation', 'E-Learning'],
        datasets: [
          {
            label: 'Sri Lanka',
            data: data.literacyDimensions.sriLanka,
            borderColor: chartColors.sriLanka,
            backgroundColor: 'rgba(30, 90, 158, 0.15)',
            pointBackgroundColor: chartColors.sriLanka
          },
          {
            label: 'Singapore',
            data: data.literacyDimensions.singapore,
            borderColor: chartColors.singapore,
            backgroundColor: 'rgba(45, 125, 210, 0.15)',
            pointBackgroundColor: chartColors.singapore
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          title: {
            display: true,
            text: 'Digital Literacy Dimensions (Score / 100)',
            font: { size: 13, weight: '600' },
            color: '#15477d'
          }
        },
        scales: {
          r: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } }
        }
      }
    }
  });
}

function createAdoptionTrendChart(data) {
  const ctx = document.getElementById('chart-trend');
  if (!ctx) return;

  const trend = data.monthlyTrend;
  registerChart({
    ctx,
    options: {
      type: 'line',
      data: {
        labels: trend.labels,
        datasets: [
          {
            label: 'Sri Lanka Adoption Index',
            data: trend.sriLanka,
            borderColor: chartColors.sriLanka,
            backgroundColor: 'rgba(30, 90, 158, 0.1)',
            fill: true,
            tension: 0.35,
            pointRadius: 4
          },
          {
            label: 'Singapore Adoption Index',
            data: trend.singapore,
            borderColor: chartColors.singapore,
            backgroundColor: 'rgba(45, 125, 210, 0.1)',
            fill: true,
            tension: 0.35,
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          title: {
            display: true,
            text: 'Digital Adoption Trend (from uploaded data)',
            font: { size: 13, weight: '600' },
            color: '#15477d'
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            title: { display: true, text: 'Index Score' }
          }
        }
      }
    }
  });
}

function createDevicePieCharts(data) {
  const ctxSL = document.getElementById('chart-device-sl');
  const ctxSG = document.getElementById('chart-device-sg');
  const pieOpts = getPieOptions('');

  if (ctxSL) {
    registerChart({
      ctx: ctxSL,
      options: {
        type: 'pie',
        data: {
          labels: ['Smartphone Only', 'Smartphone + Laptop', 'Shared Device'],
          datasets: [{ data: data.deviceOwnership.sriLanka, backgroundColor: chartColors.palette }]
        },
        options: {
          ...pieOpts,
          plugins: {
            ...pieOpts.plugins,
            title: { display: true, text: 'Sri Lanka — Device Ownership (%)', font: { size: 12, weight: '600' }, color: '#15477d' }
          }
        }
      }
    });
  }

  if (ctxSG) {
    registerChart({
      ctx: ctxSG,
      options: {
        type: 'pie',
        data: {
          labels: ['Smartphone Only', 'Smartphone + Laptop', 'Shared Device'],
          datasets: [{ data: data.deviceOwnership.singapore, backgroundColor: chartColors.palette }]
        },
        options: {
          ...pieOpts,
          plugins: {
            ...pieOpts.plugins,
            title: { display: true, text: 'Singapore — Device Ownership (%)', font: { size: 12, weight: '600' }, color: '#15477d' }
          }
        }
      }
    });
  }
}

function createOnlineActivitiesChart(data) {
  const ctx = document.getElementById('chart-activities');
  if (!ctx) return;

  const act = data.onlineActivities;
  registerChart({
    ctx,
    options: {
      type: 'line',
      data: {
        labels: act.labels,
        datasets: [
          {
            label: 'Sri Lanka (%)',
            data: act.sriLanka,
            borderColor: chartColors.sriLanka,
            backgroundColor: chartColors.sriLankaLight,
            tension: 0.3
          },
          {
            label: 'Singapore (%)',
            data: act.singapore,
            borderColor: chartColors.singapore,
            backgroundColor: chartColors.singaporeLight,
            tension: 0.3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          title: {
            display: true,
            text: 'Online Activity Participation (%)',
            font: { size: 13, weight: 600 },
            color: '#15477d'
          }
        },
        scales: { y: { beginAtZero: true, max: 100 } }
      }
    }
  });
}

function getBarOptions(title, showLegend) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: !!showLegend, position: 'bottom' },
      title: {
        display: !!title,
        text: title,
        font: { size: 13, weight: '600' },
        color: '#15477d'
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: { display: true, text: 'Percentage (%)' }
      }
    }
  };
}

function getPieOptions(title) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
      title: {
        display: !!title,
        text: title,
        font: { size: 13, weight: '600' },
        color: '#15477d'
      }
    }
  };
}
