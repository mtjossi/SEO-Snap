const SUGGESTIONS = {
  TITLE_MISSING: {
    title: 'Page has no title tag',
    fix: 'Add a descriptive <title> tag inside the <head>. Keep it between 50-60 characters.',
    example: '<title>SEO-Snap | Free On-Page SEO Analysis Tool</title>'
  },
  TITLE_TOO_SHORT: {
    title: 'Title is too short',
    fix: 'Expand your title to 50-60 characters. Include your primary keyword naturally.',
  },
  TITLE_TOO_LONG: {
    title: 'Title is too long and may be truncated',
    fix: 'Shorten your title to 50-60 characters. Google typically displays the first 60 characters.',
  },
  TITLE_OK: null,

  META_DESC_MISSING: {
    title: 'Meta description is missing',
    fix: 'Add a compelling meta description (120-155 characters) that includes your primary keyword.',
    example: '<meta name="description" content="Free instant on-page SEO analysis tool. No signup, no paywall.">'
  },
  META_DESC_TOO_SHORT: {
    title: 'Meta description is too short',
    fix: 'Expand your description to 120-155 characters for optimal SERP display.',
  },
  META_DESC_TOO_LONG: {
    title: 'Meta description is too long and will be truncated',
    fix: 'Shorten your description to 155 characters or less.',
  },
  META_DESC_OK: null,

  CANONICAL_MISSING: {
    title: 'Canonical URL is missing',
    fix: 'Add a canonical link tag to prevent duplicate content issues.',
    example: '<link rel="canonical" href="https://example.com/page">'
  },
  CANONICAL_OK: null,

  H1_MISSING: {
    title: 'No H1 heading found',
    fix: 'Every page should have exactly one H1 heading containing your primary keyword.',
  },
  H1_MULTIPLE: {
    title: 'Multiple H1 headings detected',
    fix: 'Use only one H1 per page. Convert extra H1s to H2 or H3.',
  },
  H1_TOO_LONG: {
    title: 'H1 heading is too long',
    fix: 'Keep your H1 concise — ideally under 70 characters.',
  },
  HEADING_SKIP: {
    title: 'Headings skip a level',
    fix: 'Use headings in sequential order (H1 → H2 → H3). Don\'t jump from H1 to H3.',
  },
  HEADINGS_OK: null,

  IMAGES_MISSING_ALT: {
    title: 'Images are missing alt text',
    fix: 'Add descriptive alt attributes to all images for accessibility and SEO.',
  },
  IMAGES_MISSING_DIMENSIONS: {
    title: 'Images are missing width/height attributes',
    fix: 'Add explicit width and height to images to prevent layout shift (CLS).',
  },
  IMAGES_NONE: null,
  IMAGES_OK: null,

  LINKS_EXTERNAL_NOFOLLOW_MISSING: {
    title: 'External links should use rel="nofollow"',
    fix: 'Add rel="nofollow" to external links you don\'t want to endorse. Add rel="noopener noreferrer" for security.',
  },
  LINKS_EMPTY_ANCHOR: {
    title: 'Links have empty anchor text',
    fix: 'Links need descriptive anchor text. Avoid "click here" or empty links with image-only content.',
  },
  LINKS_BROKEN: {
    title: 'Broken or JavaScript-only links found',
    fix: 'Replace href="#" or javascript: links with real URLs. Use <button> for actions, not <a>.',
  },
  LINKS_NONE: null,
  LINKS_OK: null,

  OG_MISSING_OG_TITLE: {
    title: 'OG title missing',
    fix: 'Add og:title meta tag for social media sharing.',
    example: '<meta property="og:title" content="SEO-Snap | Free SEO Analysis">'
  },
  OG_MISSING_OG_DESCRIPTION: {
    title: 'OG description missing',
    fix: 'Add og:description meta tag.',
    example: '<meta property="og:description" content="Instant on-page SEO analysis.">'
  },
  OG_MISSING_OG_IMAGE: {
    title: 'OG image missing',
    fix: 'Add og:image meta tag. Use a 1200x630px image for best results.',
    example: '<meta property="og:image" content="https://example.com/social.png">'
  },
  OG_MISSING_OG_URL: {
    title: 'OG URL missing',
    fix: 'Add og:url meta tag with the canonical URL.',
  },
  OG_MISSING_OG_TYPE: {
    title: 'OG type missing',
    fix: 'Add og:type meta tag. Common values: "website", "article", "product".',
  },
  OG_OK: null,

  SCHEMA_NONE: {
    title: 'No structured data (JSON-LD) found',
    fix: 'Add JSON-LD structured data. For a webpage, start with Organization or WebSite schema.',
    example: '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"My Site"}</script>'
  },
  SCHEMA_NO_TYPE: {
    title: 'JSON-LD block is missing @type',
    fix: 'Every JSON-LD block must have an @type property (e.g. "WebSite", "Article", "Product").',
  },
  SCHEMA_INVALID_JSON: {
    title: 'JSON-LD contains invalid JSON',
    fix: 'Fix JSON syntax errors in your structured data. Use the Schema Markup Validator to debug.',
  },
  SCHEMA_OK: null,

  CONTENT_THIN: {
    title: 'Page has very little content',
    fix: 'Add more substantial content. Aim for at least 300 words of unique, valuable text.',
  },
  CONTENT_MODERATE: {
    title: 'Content could be more substantial',
    fix: 'Consider expanding your content to 300+ words for better SEO performance.',
  },
  CONTENT_SUBSTANTIAL: null,
  READABILITY_HARD: {
    title: 'Content may be difficult to read',
    fix: 'Simplify your writing. Use shorter sentences, common words, and break up long paragraphs.',
  },

  ROBOTS_MISSING: {
    title: 'No robots.txt found',
    fix: 'Create a robots.txt file at the root of your site to guide search engine crawlers.',
  },
  ROBOTS_FOUND: null,

  SITEMAP_MISSING: {
    title: 'No sitemap.xml found',
    fix: 'Generate a sitemap.xml and submit it to Google Search Console.',
  },
  SITEMAP_FOUND: null,

  PSI_PERFORMANCE_FAIR: {
    title: 'PageSpeed performance could improve',
    fix: 'Optimize images, enable compression, reduce render-blocking resources, and minimize JavaScript.',
  },
  PSI_PERFORMANCE_POOR: {
    title: 'PageSpeed performance is poor',
    fix: 'Critical speed issues: optimize images, enable caching, reduce server response time, and defer JavaScript.',
  },
  PSI_PERFORMANCE_GOOD: null,
  PSI_LCP_SLOW: {
    title: 'Largest Contentful Paint (LCP) is slow',
    fix: 'Optimize your largest above-the-fold element. Preload hero images, reduce server response time.',
  },
  PSI_CLS_HIGH: {
    title: 'Cumulative Layout Shift (CLS) is high',
    fix: 'Set explicit width/height on images, embeds, and ads. Avoid inserting content above existing content.',
  },
  PSI_FETCH_FAILED: {
    title: 'Could not fetch PageSpeed Insights data',
    fix: 'Check your connection. If using an API key, verify it\'s correct in Settings.',
  },
};

function getSuggestion(code) {
  return SUGGESTIONS[code] || null;
}

export { SUGGESTIONS, getSuggestion };
