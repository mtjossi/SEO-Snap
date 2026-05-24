const WEIGHTS = {
  title: 15,
  metaDescription: 10,
  canonical: 5,
  headings: 15,
  images: 10,
  links: 5,
  ogTags: 10,
  schema: 10,
  content: 10,
  technical: 10
};

function calculateScore(analysisResults) {
  const categories = [];
  let totalScore = 0;

  for (const [key, weight] of Object.entries(WEIGHTS)) {
    const result = analysisResults[key];
    if (!result) continue;

    const earned = Math.round(weight * result.score);
    totalScore += earned;
    categories.push({
      key,
      weight,
      earned,
      status: result.status,
      details: result.details
    });
  }

  categories.sort((a, b) => a.earned / a.weight - b.earned / b.weight);

  return {
    totalScore,
    maxScore: 100,
    categories
  };
}

function getTopIssues(categories, limit = 3) {
  const issues = [];

  for (const cat of categories) {
    for (const detail of cat.details) {
      if (detail.code && !detail.code.endsWith('_OK') && !detail.code.endsWith('_FOUND')) {
        issues.push({
          code: detail.code,
          category: cat.key,
          status: cat.status,
          data: detail
        });
      }
    }
  }

  issues.sort((a, b) => {
    const sev = { fail: 3, warning: 2, pass: 1 };
    return sev[b.status] - sev[a.status];
  });

  return issues.slice(0, limit);
}

export { WEIGHTS, calculateScore, getTopIssues };
