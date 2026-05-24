function formatReport(results) {
  const lines = [];
  const icon = { pass: '[PASS]', warning: '[WARN]', fail: '[FAIL]' };

  lines.push('=== SEO-Snap Report ===');
  lines.push(`Overall Score: ${results.totalScore}/100`);
  lines.push('');

  if (results.topIssues?.length) {
    lines.push('--- Top Issues to Fix ---');
    for (const issue of results.topIssues) {
      lines.push(`${icon[issue.status]} ${issue.data.code}: ${issue.data.value || issue.data.count || ''}`);
    }
    lines.push('');
  }

  lines.push('--- Category Breakdown ---');
  for (const cat of results.categories) {
    lines.push(`${icon[cat.status]} ${cat.key}: ${cat.earned}/${cat.weight}`);
    for (const detail of cat.details) {
      if (!detail.code?.endsWith('_OK') && !detail.code?.endsWith('_FOUND')) {
        const val = detail.value || detail.count || '';
        lines.push(`     - ${detail.code}: ${val}`);
      }
    }
  }

  return lines.join('\n');
}

async function exportToClipboard(results) {
  const text = formatReport(results);
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  }
}

export { formatReport, exportToClipboard };
