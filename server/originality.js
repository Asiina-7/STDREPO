function shingles(value) {
  const words = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length < 3) return new Set(words);
  const result = new Set();
  for (let index = 0; index <= words.length - 3; index += 1) {
    result.add(words.slice(index, index + 3).join(' '));
  }
  return result;
}

function similarity(left, right) {
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const item of left) {
    if (right.has(item)) intersection += 1;
  }
  return Math.round((intersection / (left.size + right.size - intersection)) * 100);
}

export function auditProjectOriginality(title, abstract, projects, reportHash = '') {
  const titleShingles = shingles(title);
  const abstractShingles = shingles(abstract);
  let bestMatch = null;
  let highestSimilarity = 0;

  for (const project of projects) {
    const sameReport = reportHash && project.reportHash === reportHash;
    const titleSimilarity = similarity(titleShingles, shingles(project.title));
    const abstractSimilarity = similarity(abstractShingles, shingles(project.abstract));
    const projectSimilarity = sameReport
      ? 100
      : Math.round(titleSimilarity * 0.4 + abstractSimilarity * 0.6);

    if (projectSimilarity > highestSimilarity) {
      highestSimilarity = projectSimilarity;
      bestMatch = project;
    }
  }

  const matchedProject = highestSimilarity >= 20 ? bestMatch : null;
  return {
    similarityScore: highestSimilarity,
    originalityScore: 100 - highestSimilarity,
    matchedProjectId: matchedProject?._id?.toString() || '',
    matchedProjectTitle: matchedProject?.title || '',
    auditMethod: 'archive-text-and-file-fingerprint',
    auditedAt: new Date(),
  };
}
