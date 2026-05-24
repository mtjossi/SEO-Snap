import { analyzeTitle, analyzeMeta, analyzeCanonical, analyzeHeadings, analyzeImages, analyzeLinks, analyzeOgTags, analyzeSchema, analyzeContent, analyzeTechnical } from '../lib/analyzer.js';
import { calculateScore, getTopIssues } from '../lib/scorer.js';
import { getSuggestion } from '../lib/suggestions.js';
import { exportToClipboard } from '../lib/export.js';

let analysisResults = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await runAnalysis();

  document.getElementById('copy-report').addEventListener('click', handleCopyReport);
  document.getElementById('retry-btn').addEventListener('click', runAnalysis);

  const saveBtn = document.getElementById('save-key');
  saveBtn.addEventListener('click', saveSettings);

  const settingsToggle = document.getElementById('settings-toggle');
  settingsToggle.addEventListener('click', () => {
    const body = document.getElementById('settings-body');
    const isOpen = !body.classList.contains('hidden');
    body.classList.toggle('hidden');
    settingsToggle.classList.toggle('open', !isOpen);
  });
});

async function loadSettings() {
  const { psiApiKey } = await chrome.storage.sync.get('psiApiKey');
  if (psiApiKey) {
    document.getElementById('psi-key').value = psiApiKey;
  }
}

async function saveSettings() {
  const key = document.getElementById('psi-key').value.trim();
  await chrome.storage.sync.set({ psiApiKey: key });
  const status = document.getElementById('save-status');
  status.textContent = 'Saved!';
  setTimeout(() => { status.textContent = ''; }, 2000);
}

async function runAnalysis() {
  showLoading(true);
  showError(false);
  hideResults();
  document.getElementById('copy-report').disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('No active tab found');

    const [{ result: domData }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractDOMData
    });

    const techPromise = chrome.runtime.sendMessage({
      type: 'FETCH_TECHNICAL',
      origin: tab.url ? new URL(tab.url).origin : ''
    });

    const analysis = runFullAnalysis(domData);
    const techData = await techPromise;

    const techResult = analyzeTechnical(techData);
    const allResults = { ...analysis, technical: techResult };
    const scored = calculateScore(allResults);
    const topIssues = getTopIssues(scored.categories);

    analysisResults = { totalScore: scored.totalScore, categories: scored.categories, topIssues };

    renderResults(analysisResults);
    document.getElementById('copy-report').disabled = false;
  } catch (err) {
    showError(true, err.message || 'Failed to analyze page. Make sure you\'re on a web page, not a browser settings page.');
  } finally {
    showLoading(false);
  }
}

function extractDOMData() {
  const title = document.title;

  const metaTags = {};
  const metas = document.querySelectorAll('meta');
  for (const meta of metas) {
    const name = meta.getAttribute('name') || meta.getAttribute('property');
    const content = meta.getAttribute('content');
    if (name && content) metaTags[name] = content;
  }

  const robotsMeta = document.querySelector('meta[name="robots"]');
  if (robotsMeta) metaTags.robots = robotsMeta.getAttribute('content');

  const canonicalLink = document.querySelector('link[rel="canonical"]');
  const canonical = canonicalLink ? canonicalLink.getAttribute('href') : '';

  const headings = [];
  const headingElements = document.querySelectorAll('h1,h2,h3,h4,h5,h6');
  for (const h of headingElements) {
    headings.push({
      tag: h.tagName,
      text: h.textContent.trim().substring(0, 200)
    });
  }

  const links = [];
  const pageOrigin = window.location.origin;
  const anchors = document.querySelectorAll('a[href]');
  for (const a of anchors) {
    const href = a.getAttribute('href');
    if (!href) continue;
    let external = false;
    try {
      external = new URL(href, window.location.href).origin !== pageOrigin;
    } catch {
      external = false;
    }
    links.push({
      href,
      text: a.textContent.trim().substring(0, 100) || '',
      external,
      nofollow: a.relList.contains('nofollow')
    });
  }

  const images = [];
  const imgElements = document.querySelectorAll('img');
  for (const img of imgElements) {
    images.push({
      src: img.getAttribute('src') || img.currentSrc || '',
      alt: img.getAttribute('alt') || '',
      width: img.naturalWidth || img.getAttribute('width') || null,
      height: img.naturalHeight || img.getAttribute('height') || null
    });
  }

  const jsonLd = [];
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    if (script.textContent) jsonLd.push(script.textContent.trim());
  }

  const bodyText = document.body ? document.body.innerText : '';
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

  let readability = { score: 0, level: 'N/A' };
  if (wordCount > 50) {
    const sentences = bodyText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const wordArr = bodyText.split(/\s+/).filter(Boolean);
    if (sentences.length > 0) {
      const syllableCount = wordArr.reduce((sum, word) => {
        return sum + countSyllables(word);
      }, 0);
      const score = 206.835 - 1.015 * (wordArr.length / sentences.length) - 84.6 * (syllableCount / wordArr.length);
      const rounded = Math.max(0, Math.min(100, Math.round(score)));
      let level = 'Advanced';
      if (rounded >= 90) level = '5th grade';
      else if (rounded >= 80) level = '6th grade';
      else if (rounded >= 70) level = '7th grade';
      else if (rounded >= 60) level = '8th-9th grade';
      else if (rounded >= 50) level = '10th-12th grade';
      else if (rounded >= 30) level = 'College';
      readability = { score: rounded, level };
    }
  }

  return { title, metaTags, canonical, headings, links, images, jsonLd, wordCount, readability };
}

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

function runFullAnalysis(domData) {
  return {
    title: analyzeTitle(domData),
    metaDescription: analyzeMeta(domData),
    canonical: analyzeCanonical(domData),
    headings: analyzeHeadings(domData),
    images: analyzeImages(domData),
    links: analyzeLinks(domData),
    ogTags: analyzeOgTags(domData),
    schema: analyzeSchema(domData),
    content: analyzeContent(domData)
  };
}

function renderResults(results) {
  renderTopIssues(results.topIssues);
  renderCategories(results.categories);
  renderScore(results.totalScore);
}

function renderScore(score) {
  const el = document.getElementById('header-score');
  el.className = 'header-score';
  if (score >= 80) el.classList.add('pass');
  else if (score >= 50) el.classList.add('warning');
  else el.classList.add('fail');
  el.querySelector('.score-value').textContent = score;
}

function renderTopIssues(issues) {
  const container = document.getElementById('top-issues');
  const list = document.getElementById('top-issues-list');

  if (!issues.length) {
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  list.innerHTML = '';

  for (const issue of issues) {
    const suggestion = getSuggestion(issue.code);
    if (!suggestion) continue;

    const card = document.createElement('div');
    card.className = 'top-issue-card';

    const iconClass = issue.status === 'fail' ? 'fail' : 'warning';
    const iconSymbol = issue.status === 'fail' ? '!' : '!';

    card.innerHTML = `
      <div class="top-issue-header">
        <div class="issue-icon ${iconClass}">${iconSymbol}</div>
        <div class="issue-content">
          <div class="issue-title">${escapeHtml(suggestion.title)}</div>
          <div class="issue-fix">${escapeHtml(suggestion.fix)}</div>
          ${suggestion.example ? `<div class="issue-fix"><code>${escapeHtml(suggestion.example)}</code></div>` : ''}
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      const catCard = document.querySelector(`.category-card[data-key="${issue.category}"]`);
      if (catCard) {
        catCard.classList.add('open');
        catCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    list.appendChild(card);
  }
}

function renderCategories(categories) {
  const container = document.getElementById('categories');
  const list = document.getElementById('categories-list');
  container.classList.remove('hidden');
  list.innerHTML = '';

  const labels = {
    title: 'Title',
    metaDescription: 'Meta Description',
    canonical: 'Canonical',
    headings: 'Headings',
    images: 'Images',
    links: 'Links',
    ogTags: 'Open Graph',
    schema: 'Structured Data',
    content: 'Content Quality',
    technical: 'Technical SEO'
  };

  for (const cat of categories) {
    const card = document.createElement('div');
    card.className = 'category-card';
    card.dataset.key = cat.key;

    const isTechnical = cat.key === 'technical';

    const detailHtml = cat.details.map(d => {
      const suggestion = getSuggestion(d.code);
      const statusClass = cat.status;
      return `
        <div class="detail-item">
          <span class="detail-dot ${statusClass}"></span>
          <span>${suggestion ? escapeHtml(suggestion.title) : escapeHtml(d.code)}</span>
        </div>
      `;
    }).join('');

    card.innerHTML = `
      <div class="category-header">
        <div class="category-label">
          <span class="category-status ${cat.status}"></span>
          <span>${labels[cat.key] || cat.key}</span>
        </div>
        <span class="category-score ${cat.status}">${cat.earned}/${cat.weight}</span>
        <span class="category-arrow">&#9660;</span>
      </div>
      <div class="category-details">
        ${detailHtml}
        ${isTechnical ? `
          <div class="psi-trigger">
            <button class="btn btn-secondary btn-small run-lighthouse-btn">Run Lighthouse</button>
            <span class="psi-status" style="font-size:12px;margin-left:8px;color:var(--text-muted)"></span>
          </div>
        ` : ''}
      </div>
    `;

    card.querySelector('.category-header').addEventListener('click', () => {
      card.classList.toggle('open');
      if (isTechnical && card.classList.contains('open')) {
        card.querySelector('.run-lighthouse-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          runLighthouse(card);
        });
      }
    });

    list.appendChild(card);
  }
}

async function runLighthouse(card) {
  const btn = card.querySelector('.run-lighthouse-btn');
  const status = card.querySelector('.psi-status');
  btn.disabled = true;
  status.textContent = 'Fetching…';
  btn.textContent = 'Loading…';

  try {
    const { psiApiKey } = await chrome.storage.sync.get('psiApiKey');
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const result = await chrome.runtime.sendMessage({
      type: 'FETCH_PSI',
      url: tab.url,
      apiKey: psiApiKey || ''
    });

    if (!analysisResults) return;

    const techData = { robots: null, sitemap: null, psi: result };
    const techResult = analyzeTechnical(techData);

    const catIndex = analysisResults.categories.findIndex(c => c.key === 'technical');
    if (catIndex !== -1) {
      const old = analysisResults.categories[catIndex];
      analysisResults.categories[catIndex] = { ...techResult, key: 'technical', weight: 10, earned: Math.round(10 * techResult.score) };
      const diff = analysisResults.categories[catIndex].earned - old.earned;
      analysisResults.totalScore += diff;
    }

    renderCategories(analysisResults.categories);
    renderScore(analysisResults.totalScore);
    status.textContent = result.success ? 'Done!' : 'Failed';
    setTimeout(() => { status.textContent = ''; }, 2000);
  } catch (err) {
    status.textContent = 'Error';
    setTimeout(() => { status.textContent = ''; }, 2000);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Run Lighthouse';
  }
}

async function handleCopyReport() {
  if (!analysisResults) return;
  const success = await exportToClipboard(analysisResults);
  const btn = document.getElementById('copy-report');
  if (success) {
    const original = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = original; }, 2000);
  }
}

function showLoading(visible) {
  const el = document.getElementById('loading');
  el.classList.toggle('hidden', !visible);
}

function showError(visible, message = '') {
  const el = document.getElementById('error');
  el.classList.toggle('hidden', !visible);
  document.getElementById('error-message').textContent = message;
}

function hideResults() {
  document.getElementById('top-issues').classList.add('hidden');
  document.getElementById('categories').classList.add('hidden');
  document.getElementById('header-score').className = 'header-score';
  document.getElementById('header-score').querySelector('.score-value').textContent = '—';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
