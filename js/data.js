/**
 * Research Dashboard - Shared dataset (localStorage) & analytics
 * Pipeline: Google Form → Google Sheets → CSV export → Admin upload
 */

const ResearchData = {
  STORAGE_KEY: 'research_survey_dataset',
  AUTH_KEY: 'research_admin_authenticated',

  getDataset() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.rows?.length ? parsed : null;
    } catch {
      return null;
    }
  },

  saveDataset(payload) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
  },

  clearDataset() {
    localStorage.removeItem(this.STORAGE_KEY);
  },

  hasDataset() {
    const d = this.getDataset();
    return !!(d && d.rows && d.rows.length);
  },

  parseCSV(text) {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim().split('\n');
    if (lines.length < 2) throw new Error('CSV must include a header row and at least one data row.');

    const headers = parseCSVLine(lines[0]).map(normalizeHeader);
    const rows = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = parseCSVLine(line);
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = (values[idx] || '').trim();
      });
      rows.push(row);
    }

    if (!rows.length) throw new Error('No data rows found in CSV.');
    return { headers, rows };
  },

  getRows(filters = {}) {
    const dataset = this.getDataset();
    if (!dataset) return [];
    return dataset.rows.filter((row) => matchesFilters(row, filters));
  },

  computeAggregates(filters = {}) {
    const rows = this.getRows(filters);
    const lk = rows.filter((r) => isCountry(r, 'sri lanka'));
    const sg = rows.filter((r) => isCountry(r, 'singapore'));

    const smartphone = {
      sriLanka: avgScore(lk, scoreSmartphone),
      singapore: avgScore(sg, scoreSmartphone)
    };
    const internet = {
      sriLanka: avgScore(lk, scoreInternet),
      singapore: avgScore(sg, scoreInternet)
    };
    const aiTools = {
      sriLanka: avgScore(lk, scoreAiTools),
      singapore: avgScore(sg, scoreAiTools)
    };
    const digitalLiteracy = {
      sriLanka: avgScore(lk, scoreLiteracy),
      singapore: avgScore(sg, scoreLiteracy)
    };
    const adoptionScore = {
      sriLanka: avgScore(lk, scoreAdoption),
      singapore: avgScore(sg, scoreAdoption)
    };

    return {
      total: rows.length,
      sriLankaCount: lk.length,
      singaporeCount: sg.length,
      countries: ['Sri Lanka', 'Singapore'],
      smartphone,
      internet,
      aiTools,
      digitalLiteracy,
      adoptionScore,
      eLearning: {
        sriLanka: avgScore(lk, scoreELearning),
        singapore: avgScore(sg, scoreELearning)
      },
      onlineSafety: {
        sriLanka: avgScore(lk, scoreOnlineSafety),
        singapore: avgScore(sg, scoreOnlineSafety)
      },
      contentCreation: {
        sriLanka: avgScore(lk, scoreContentCreation),
        singapore: avgScore(sg, scoreContentCreation)
      },
      deviceOwnership: {
        sriLanka: deviceDistribution(lk),
        singapore: deviceDistribution(sg)
      },
      literacyDimensions: {
        sriLanka: literacyRadar(lk),
        singapore: literacyRadar(sg)
      },
      monthlyTrend: buildMonthlyTrend(rows),
      onlineActivities: buildOnlineActivities(lk, sg),
      internetDistribution: {
        sriLankaGood: pctGoodInternet(lk),
        sriLankaLimited: 100 - pctGoodInternet(lk),
        singaporeGood: pctGoodInternet(sg),
        singaporeLimited: 100 - pctGoodInternet(sg)
      },
      insights: generateInsights({
        smartphone, internet, aiTools, digitalLiteracy, adoptionScore,
        sriLankaCount: lk.length, singaporeCount: sg.length, total: rows.length
      })
    };
  },

  getSummaryStats() {
    const dataset = this.getDataset();
    if (!dataset) return null;
    const agg = this.computeAggregates();
    return {
      total: dataset.rows.length,
      sriLanka: agg.sriLankaCount,
      singapore: agg.singaporeCount,
      uploadedAt: dataset.uploadedAt,
      fileName: dataset.fileName
    };
  }
};

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function normalizeHeader(h) {
  return h.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^\w_]/g, '');
}

function getVal(row, aliases) {
  for (const key of aliases) {
    if (row[key] !== undefined && row[key] !== '') return row[key];
  }
  return '';
}

function isCountry(row, country) {
  const c = getVal(row, ['country', 'nation', 'location']).toLowerCase();
  if (country === 'sri lanka') return c.includes('sri') || c === 'lk' || c === 'lanka';
  if (country === 'singapore') return c.includes('singapore') || c === 'sg';
  return false;
}

function matchesFilters(row, filters) {
  if (filters.country && filters.country !== 'all') {
    if (filters.country === 'lk' && !isCountry(row, 'sri lanka')) return false;
    if (filters.country === 'sg' && !isCountry(row, 'singapore')) return false;
  }
  const gender = getVal(row, ['gender', 'sex']).toLowerCase();
  if (filters.gender && filters.gender !== 'all') {
    if (filters.gender === 'male' && !gender.startsWith('m')) return false;
    if (filters.gender === 'female' && !gender.startsWith('f')) return false;
    if (filters.gender === 'other' && (gender.startsWith('m') || gender.startsWith('f'))) return false;
  }
  const age = parseInt(getVal(row, ['age', 'age_group']), 10);
  if (filters.age && filters.age !== 'all' && !isNaN(age)) {
    if (filters.age === '18-20' && (age < 18 || age > 20)) return false;
    if (filters.age === '21-23' && (age < 21 || age > 23)) return false;
    if (filters.age === '24-25' && (age < 24 || age > 25)) return false;
  }
  return true;
}

function avgScore(rows, scorer) {
  if (!rows.length) return 0;
  const sum = rows.reduce((acc, r) => acc + scorer(r), 0);
  return Math.round(sum / rows.length);
}

function mapLevel(value, map) {
  const v = String(value).toLowerCase().trim();
  for (const [key, score] of Object.entries(map)) {
    if (v.includes(key)) return score;
  }
  const num = parseFloat(v);
  if (!isNaN(num)) {
    if (num <= 5) return Math.round(num * 20);
    return Math.min(100, Math.round(num));
  }
  return 0;
}

function scoreSmartphone(row) {
  return mapLevel(getVal(row, ['smartphone', 'smartphone_usage', 'phone_usage']), {
    daily: 100, weekly: 75, moderate: 60, sometimes: 50, rarely: 30, never: 0
  });
}

function scoreInternet(row) {
  return mapLevel(getVal(row, ['internet', 'internet_access', 'connectivity']), {
    excellent: 100, good: 85, high: 90, moderate: 60, average: 55,
    limited: 35, poor: 15, low: 25, unreliable: 30
  });
}

function scoreAiTools(row) {
  return mapLevel(getVal(row, ['ai_tools', 'aitools', 'ai_tool_usage', 'ai_usage']), {
    weekly: 100, daily: 100, often: 85, sometimes: 60, moderate: 55,
    rarely: 30, never: 0, no: 0
  });
}

function scoreLiteracy(row) {
  return mapLevel(getVal(row, ['digital_literacy', 'literacy', 'digital_skills']), {
    excellent: 100, high: 85, good: 75, moderate: 60, average: 50, low: 35, poor: 20
  });
}

function scoreAdoption(row) {
  return Math.round(
    (scoreSmartphone(row) + scoreInternet(row) + scoreAiTools(row) + scoreLiteracy(row)) / 4
  );
}

function scoreELearning(row) {
  return mapLevel(getVal(row, ['e_learning', 'elearning', 'online_learning']), {
    weekly: 100, often: 80, sometimes: 55, rarely: 30, never: 0
  }) || scoreLiteracy(row) * 0.9;
}

function scoreOnlineSafety(row) {
  return mapLevel(getVal(row, ['online_safety', 'safety', 'cyber_safety']), {
    excellent: 100, high: 85, good: 70, moderate: 50, low: 35
  }) || scoreLiteracy(row) * 0.85;
}

function scoreContentCreation(row) {
  return mapLevel(getVal(row, ['content_creation', 'creation', 'creative_skills']), {
    excellent: 100, high: 80, good: 65, moderate: 45, low: 30
  }) || scoreLiteracy(row) * 0.75;
}

function deviceDistribution(rows) {
  const counts = { smartphone: 0, both: 0, shared: 0 };
  rows.forEach((r) => {
    const d = getVal(r, ['device', 'device_ownership', 'devices']).toLowerCase();
    if (d.includes('laptop') || d.includes('both') || d.includes('computer')) counts.both++;
    else if (d.includes('shared')) counts.shared++;
    else counts.smartphone++;
  });
  const t = rows.length || 1;
  return [
    Math.round((counts.smartphone / t) * 100),
    Math.round((counts.both / t) * 100),
    Math.round((counts.shared / t) * 100)
  ];
}

function literacyRadar(rows) {
  const base = avgScore(rows, scoreLiteracy);
  const safety = avgScore(rows, scoreOnlineSafety);
  const create = avgScore(rows, scoreContentCreation);
  const learn = avgScore(rows, scoreELearning);
  return [
    base,
    safety,
    Math.round((base + safety) / 2),
    create,
    Math.round((base + learn) / 2)
  ];
}

function pctGoodInternet(rows) {
  if (!rows.length) return 0;
  const good = rows.filter((r) => scoreInternet(r) >= 60).length;
  return Math.round((good / rows.length) * 100);
}

function buildMonthlyTrend(rows) {
  const months = {};
  rows.forEach((r) => {
    const dateStr = getVal(r, ['date', 'timestamp', 'submitted']);
    if (!dateStr) return;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!months[key]) months[key] = { lk: [], sg: [] };
    if (isCountry(r, 'sri lanka')) months[key].lk.push(scoreAdoption(r));
    if (isCountry(r, 'singapore')) months[key].sg.push(scoreAdoption(r));
  });

  const keys = Object.keys(months).sort();
  if (keys.length < 2) {
    return {
      labels: ['Responses'],
      sriLanka: [avgScore(rows.filter((r) => isCountry(r, 'sri lanka')), scoreAdoption)],
      singapore: [avgScore(rows.filter((r) => isCountry(r, 'singapore')), scoreAdoption)]
    };
  }

  return {
    labels: keys.map((k) => {
      const [y, m] = k.split('-');
      const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return names[parseInt(m, 10) - 1] || k;
    }),
    sriLanka: keys.map((k) => avgArr(months[k].lk)),
    singapore: keys.map((k) => avgArr(months[k].sg))
  };
}

function avgArr(arr) {
  if (!arr.length) return 0;
  return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
}

function buildOnlineActivities(lk, sg) {
  const fields = [
    { label: 'Social Media', keys: ['social_media', 'socialmedia'] },
    { label: 'E-Learning', keys: ['e_learning', 'elearning'] },
    { label: 'E-Commerce', keys: ['e_commerce', 'ecommerce'] },
    { label: 'Gaming', keys: ['gaming', 'games'] },
    { label: 'News', keys: ['news', 'news_media'] }
  ];

  const labels = [];
  const sriLanka = [];
  const singapore = [];

  fields.forEach(({ label, keys }) => {
    const hasLk = lk.some((r) => getVal(r, keys));
    const hasSg = sg.some((r) => getVal(r, keys));
    if (!hasLk && !hasSg) return;
    labels.push(label);
    sriLanka.push(avgScore(lk, (r) => mapLevel(getVal(r, keys), { daily: 100, weekly: 90, often: 80, yes: 85, sometimes: 55, rarely: 25, never: 0 }) || scoreSmartphone(r) * 0.9));
    singapore.push(avgScore(sg, (r) => mapLevel(getVal(r, keys), { daily: 100, weekly: 90, often: 80, yes: 85, sometimes: 55, rarely: 25, never: 0 }) || scoreSmartphone(r) * 0.9));
  });

  if (!labels.length) {
    return {
      labels: ['Smartphone', 'Internet', 'AI Tools', 'Literacy'],
      sriLanka: [avgScore(lk, scoreSmartphone), avgScore(lk, scoreInternet), avgScore(lk, scoreAiTools), avgScore(lk, scoreLiteracy)],
      singapore: [avgScore(sg, scoreSmartphone), avgScore(sg, scoreInternet), avgScore(sg, scoreAiTools), avgScore(sg, scoreLiteracy)]
    };
  }

  return { labels, sriLanka, singapore };
}

function generateInsights(metrics) {
  const insights = [];
  const gapAdoption = metrics.adoptionScore.singapore - metrics.adoptionScore.sriLanka;
  const gapAi = metrics.aiTools.singapore - metrics.aiTools.sriLanka;
  const gapInternet = metrics.internet.singapore - metrics.internet.sriLanka;

  insights.push(
    `Dataset contains ${metrics.total} responses (${metrics.sriLankaCount} Sri Lanka, ${metrics.singaporeCount} Singapore).`
  );
  insights.push(
    `Overall digital adoption score: Sri Lanka ${metrics.adoptionScore.sriLanka}% vs Singapore ${metrics.adoptionScore.singapore}% (gap: ${gapAdoption >= 0 ? '+' : ''}${gapAdoption}%).`
  );
  insights.push(
    `Smartphone usage averages ${metrics.smartphone.sriLanka}% (LK) and ${metrics.smartphone.singapore}% (SG).`
  );
  if (gapAi >= 15) {
    insights.push(`AI tool usage shows the largest skill gap (${gapAi}%), suggesting priority for AI literacy programmes.`);
  }
  if (gapInternet >= 15) {
    insights.push(`Internet access differs by ${gapInternet}%; connectivity initiatives may benefit Sri Lankan youth.`);
  }
  if (metrics.digitalLiteracy.sriLanka < 60) {
    insights.push('Sri Lankan digital literacy scores are below 60% — structured online courses are recommended.');
  }
  if (metrics.aiTools.sriLanka < 50) {
    insights.push('Low AI tool adoption in Sri Lanka — introductory AI workshops could accelerate uptake.');
  }
  return insights;
}

function generateRecommendations(agg) {
  const recs = [];
  const THRESHOLD = 55;

  const overallInternet = (agg.internet.sriLanka + agg.internet.singapore) / 2;
  const overallAi = (agg.aiTools.sriLanka + agg.aiTools.singapore) / 2;
  const overallLit = (agg.digitalLiteracy.sriLanka + agg.digitalLiteracy.singapore) / 2;

  if (agg.internet.sriLanka < THRESHOLD || overallInternet < THRESHOLD) {
    recs.push({
      category: 'Digital Awareness Programmes',
      tag: 'Priority — Connectivity',
      icon: '📶',
      title: 'Expand Reliable Internet Access',
      text: `Sri Lankan internet access score is ${agg.internet.sriLanka}% (threshold ${THRESHOLD}%). Partner with ISPs for affordable youth data plans and community Wi-Fi hubs.`
    });
    recs.push({
      category: 'Digital Awareness Programmes',
      tag: 'Awareness',
      icon: '🛡️',
      title: 'Digital Safety & Connectivity Workshops',
      text: 'Run campus workshops on safe internet use, privacy, and making the most of limited bandwidth environments.'
    });
  }

  if (agg.aiTools.sriLanka < THRESHOLD || agg.aiTools.singapore < THRESHOLD || overallAi < THRESHOLD) {
    recs.push({
      category: 'Skill Improvement',
      tag: 'AI Skills',
      icon: '🤖',
      title: 'Introductory AI Learning Platforms',
      text: `AI tool usage is ${agg.aiTools.sriLanka}% (LK) and ${agg.aiTools.singapore}% (SG). Offer free modules on ChatGPT, study assistants, and ethical AI use.`
    });
  }

  if (agg.digitalLiteracy.sriLanka < THRESHOLD || overallLit < THRESHOLD) {
    recs.push({
      category: 'Online Learning Platforms',
      tag: 'E-Learning',
      icon: '💻',
      title: 'Subsidized Online Course Access',
      text: `Digital literacy averages ${agg.digitalLiteracy.sriLanka}% (LK). Provide MOOC scholarships (Coursera, edX, local platforms) for certified skill paths.`
    });
    recs.push({
      category: 'Skill Improvement',
      tag: 'Literacy',
      icon: '📚',
      title: 'Structured Digital Literacy Curriculum',
      text: 'Embed practical modules on online research, critical thinking, and content evaluation in university foundation programmes.'
    });
  }

  if (agg.smartphone.sriLanka >= 70 && agg.internet.sriLanka < THRESHOLD) {
    recs.push({
      category: 'Digital Awareness Programmes',
      tag: 'Mobile-First',
      icon: '📱',
      title: 'Mobile-Optimized Learning Content',
      text: 'High smartphone use with weaker internet suggests offline-first apps and downloadable learning packs.'
    });
  }

  if (agg.eLearning.sriLanka < THRESHOLD) {
    recs.push({
      category: 'Online Learning Platforms',
      tag: 'Collaboration',
      icon: '🤝',
      title: 'Cross-Border Virtual Exchange',
      text: `E-learning participation is ${agg.eLearning.sriLanka}% in Sri Lanka. Joint online modules with Singapore institutions can share best practices.`
    });
  }

  if (agg.contentCreation.sriLanka < THRESHOLD) {
    recs.push({
      category: 'Skill Improvement',
      tag: 'Creation',
      icon: '🎨',
      title: 'Digital Content Creation Labs',
      text: `Content creation skills score ${agg.contentCreation.sriLanka}% (LK). Provide access to video, design, and portfolio tools on campus.`
    });
  }

  if (!recs.length) {
    recs.push({
      category: 'General',
      tag: 'Maintain',
      icon: '✅',
      title: 'Sustain Current Digital Programmes',
      text: 'Uploaded data shows relatively balanced adoption metrics. Continue monitoring via periodic CSV uploads from Google Sheets.'
    });
  }

  return recs;
}
