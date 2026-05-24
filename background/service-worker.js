chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

async function fetchRobotsTxt(origin) {
  try {
    const response = await fetch(`${origin}/robots.txt`);
    if (!response.ok) return { status: response.status, found: false };
    const text = await response.text();
    return { found: true, content: text };
  } catch (err) {
    return { found: false, error: err.message };
  }
}

async function fetchSitemap(origin) {
  try {
    const response = await fetch(`${origin}/sitemap.xml`);
    if (!response.ok) return { status: response.status, found: false };
    const text = await response.text();
    return { found: true, content: text };
  } catch {
    return { found: false };
  }
}

async function fetchPageSpeed(url, apiKey) {
  const params = new URLSearchParams({ url });
  if (apiKey) params.set('key', apiKey);
  try {
    const response = await fetch(`https://www.googleapis.com/pagespeed/v5/runPagespeed?${params}`);
    if (!response.ok) return { status: response.status, success: false };
    const data = await response.json();
    return { success: true, data };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'FETCH_TECHNICAL') {
    (async () => {
      const [robots, sitemap] = await Promise.all([
        fetchRobotsTxt(message.origin),
        fetchSitemap(message.origin)
      ]);
      sendResponse({ robots, sitemap });
    })();
    return true;
  }

  if (message.type === 'FETCH_PSI') {
    (async () => {
      const result = await fetchPageSpeed(message.url, message.apiKey);
      sendResponse(result);
    })();
    return true;
  }
});
