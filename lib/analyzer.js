function analyzeTitle(raw) {
  const title = raw.title || '';
  const details = [];
  let score = 1;

  if (!title) {
    details.push({ code: 'TITLE_MISSING', value: '' });
    score = 0;
  } else {
    const len = title.length;
    if (len < 30) {
      details.push({ code: 'TITLE_TOO_SHORT', value: title, actual: len, recommended: '50-60' });
      score = 0.7;
    } else if (len > 60) {
      details.push({ code: 'TITLE_TOO_LONG', value: title, actual: len, recommended: '50-60' });
      score = 0.7;
    } else {
      details.push({ code: 'TITLE_OK', value: title, actual: len });
    }
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeMeta(raw) {
  const desc = raw.metaTags?.description || '';
  const details = [];
  let score = 1;

  if (!desc) {
    details.push({ code: 'META_DESC_MISSING' });
    score = 0;
  } else {
    const len = desc.length;
    if (len < 70) {
      details.push({ code: 'META_DESC_TOO_SHORT', value: desc, actual: len, recommended: '120-155' });
      score = 0.5;
    } else if (len > 160) {
      details.push({ code: 'META_DESC_TOO_LONG', value: desc, actual: len, recommended: '120-155' });
      score = 0.5;
    } else {
      details.push({ code: 'META_DESC_OK', value: desc, actual: len });
    }
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeCanonical(raw) {
  const canonical = raw.canonical || '';
  const details = [];
  let score = 1;

  if (!canonical) {
    details.push({ code: 'CANONICAL_MISSING' });
    score = 0.5;
  } else {
    details.push({ code: 'CANONICAL_OK', value: canonical });
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeHeadings(raw) {
  const headings = raw.headings || [];
  const details = [];
  let score = 1;

  const h1s = headings.filter(h => h.tag === 'H1');
  if (h1s.length === 0) {
    details.push({ code: 'H1_MISSING' });
    score = 0;
  } else if (h1s.length > 1) {
    details.push({ code: 'H1_MULTIPLE', count: h1s.length });
    score = Math.max(0, score - 0.4);
  } else {
    const h1 = h1s[0];
    if (h1.text.length > 70) {
      details.push({ code: 'H1_TOO_LONG', value: h1.text, length: h1.text.length });
      score -= 0.1;
    } else {
      details.push({ code: 'H1_OK', value: h1.text });
    }
  }

  let prevLevel = 0;
  for (const h of headings) {
    const level = parseInt(h.tag[1]);
    if (level > prevLevel + 1 && prevLevel !== 0) {
      details.push({ code: 'HEADING_SKIP', from: `H${prevLevel}`, to: h.tag });
      score = Math.max(0, score - 0.3);
      break;
    }
    prevLevel = level;
  }

  if (!details.some(d => d.code === 'HEADING_SKIP') && headings.length > 0) {
    details.push({ code: 'HEADINGS_OK', count: headings.length });
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeImages(raw) {
  const images = raw.images || [];
  const details = [];
  const missingAlt = [];
  const missingDimensions = [];

  for (const img of images) {
    if (!img.alt || img.alt.trim() === '') {
      missingAlt.push(img.src);
    }
    if (!img.width || !img.height) {
      missingDimensions.push(img.src);
    }
  }

  if (images.length === 0) {
    details.push({ code: 'IMAGES_NONE' });
    return { status: 'pass', score: 1, details };
  }

  const totalIssues = missingAlt.length + missingDimensions.length;
  const maxIssues = images.length * 2;
  const score = Math.max(0, 1 - totalIssues / maxIssues);

  if (missingAlt.length > 0) {
    details.push({ code: 'IMAGES_MISSING_ALT', count: missingAlt.length, total: images.length, samples: missingAlt.slice(0, 3) });
  }
  if (missingDimensions.length > 0) {
    details.push({ code: 'IMAGES_MISSING_DIMENSIONS', count: missingDimensions.length, total: images.length });
  }
  if (totalIssues === 0) {
    details.push({ code: 'IMAGES_OK', count: images.length });
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeLinks(raw) {
  const links = raw.links || [];
  const details = [];
  let score = 1;

  const internal = links.filter(l => !l.external);
  const external = links.filter(l => l.external);
  const nofollowExternal = external.filter(l => l.nofollow);
  const emptyAnchor = links.filter(l => !l.text || l.text.trim() === '');
  const brokenAnchors = links.filter(l => l.href === '#' || l.href.startsWith('javascript:'));

  if (links.length === 0) {
    details.push({ code: 'LINKS_NONE' });
    return { status: 'pass', score: 1, details };
  }

  if (external.length > 0 && nofollowExternal.length < external.length) {
    const missingNofollow = external.length - nofollowExternal.length;
    details.push({ code: 'LINKS_EXTERNAL_NOFOLLOW_MISSING', missing: missingNofollow, total: external.length });
    score = Math.max(0, score - missingNofollow / external.length * 0.3);
  }

  if (emptyAnchor.length > 0) {
    details.push({ code: 'LINKS_EMPTY_ANCHOR', count: emptyAnchor.length });
    score = Math.max(0, score - emptyAnchor.length / links.length * 0.2);
  }

  if (brokenAnchors.length > 0) {
    details.push({ code: 'LINKS_BROKEN', count: brokenAnchors.length });
    score = Math.max(0, score - 0.2);
  }

  if (!details.length) {
    details.push({ code: 'LINKS_OK', internal: internal.length, external: external.length });
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeOgTags(raw) {
  const og = raw.metaTags || {};
  const details = [];
  let score = 1;

  const checks = ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'];

  for (const tag of checks) {
    if (!og[tag]) {
      details.push({ code: `OG_MISSING_${tag.replace(':', '_').toUpperCase()}`, tag });
      score -= 0.2;
    }
  }

  if (score === 1) {
    details.push({ code: 'OG_OK' });
  }

  score = Math.max(0, score);
  return { status: scoreToStatus(score), score, details };
}

function analyzeSchema(raw) {
  const jsonLd = raw.jsonLd || [];
  const details = [];
  let score = 1;

  if (jsonLd.length === 0) {
    details.push({ code: 'SCHEMA_NONE' });
    score = 0;
  } else {
    for (const block of jsonLd) {
      try {
        const parsed = JSON.parse(block);
        if (!parsed['@type']) {
          details.push({ code: 'SCHEMA_NO_TYPE' });
          score -= 0.3;
        }
      } catch {
        details.push({ code: 'SCHEMA_INVALID_JSON' });
        score -= 0.5;
      }
    }
  }

  if (score === 1 && jsonLd.length > 0) {
    details.push({ code: 'SCHEMA_OK', count: jsonLd.length });
  }

  score = Math.max(0, score);
  return { status: scoreToStatus(score), score, details };
}

const FLESCH_CONSONANTS_RE = /[bcdfghjklmnpqrstvwxyz]/i;
const FLESCH_VOWELS_RE = /[aeiou]/i;

function analyzeContent(raw) {
  const wordCount = raw.wordCount || 0;
  const readable = raw.readability || { score: 0, level: 'N/A' };
  const details = [];
  let score = 1;

  if (wordCount < 100) {
    details.push({ code: 'CONTENT_THIN', wordCount, recommended: 300 });
    score = 0.3;
  } else if (wordCount < 300) {
    details.push({ code: 'CONTENT_MODERATE', wordCount, recommended: 300 });
    score = 0.6;
  } else {
    details.push({ code: 'CONTENT_SUBSTANTIAL', wordCount });
  }

  if (readable.score > 0) {
    if (readable.score < 30) {
      details.push({ code: 'READABILITY_HARD', score: readable.score, level: readable.level });
      score -= 0.1;
    }
  }

  return { status: scoreToStatus(score), score, details };
}

function analyzeTechnical(techData) {
  const details = [];
  let score = 1;

  if (techData) {
    if (techData.robots?.found) {
      details.push({ code: 'ROBOTS_FOUND' });
    } else {
      details.push({ code: 'ROBOTS_MISSING' });
      score -= 0.2;
    }

    if (techData.sitemap?.found) {
      details.push({ code: 'SITEMAP_FOUND' });
    } else {
      details.push({ code: 'SITEMAP_MISSING' });
      score -= 0.2;
    }
  }

  if (techData?.psi?.success) {
    const psi = techData.psi.data.lighthouseResult;
    const perf = psi.categories.performance.score * 100;
    const audits = psi.audits;

    if (perf >= 90) {
      details.push({ code: 'PSI_PERFORMANCE_GOOD', score: Math.round(perf) });
    } else if (perf >= 50) {
      details.push({ code: 'PSI_PERFORMANCE_FAIR', score: Math.round(perf) });
      score -= 0.15;
    } else {
      details.push({ code: 'PSI_PERFORMANCE_POOR', score: Math.round(perf) });
      score -= 0.3;
    }

    if (audits?.['largest-contentful-paint']) {
      const lcp = audits['largest-contentful-paint'].numericValue / 1000;
      if (lcp > 4) {
        details.push({ code: 'PSI_LCP_SLOW', value: `${lcp.toFixed(1)}s` });
        score -= 0.1;
      }
    }

    if (audits?.['cumulative-layout-shift']) {
      const cls = audits['cumulative-layout-shift'].numericValue;
      if (cls > 0.25) {
        details.push({ code: 'PSI_CLS_HIGH', value: cls.toFixed(3) });
        score -= 0.1;
      }
    }
  } else if (techData?.psi && !techData.psi.success) {
    details.push({ code: 'PSI_FETCH_FAILED', error: techData.psi.error || `HTTP ${techData.psi.status}` });
  }

  score = Math.max(0, score);
  return { status: scoreToStatus(score), score, details };
}

function scoreToStatus(score) {
  if (score >= 0.8) return 'pass';
  if (score >= 0.4) return 'warning';
  return 'fail';
}

export {
  analyzeTitle,
  analyzeMeta,
  analyzeCanonical,
  analyzeHeadings,
  analyzeImages,
  analyzeLinks,
  analyzeOgTags,
  analyzeSchema,
  analyzeContent,
  analyzeTechnical
};
