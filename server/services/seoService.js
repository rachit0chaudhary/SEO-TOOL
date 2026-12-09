export async function enrichSeoData({ keyword }) {
  try {
    // Phase 4 focuses on Claude generation; DataForSEO integration comes next.
    // Return a stable placeholder shape that matches the schema.
    return {
      searchVolume: null,
      difficulty: null,
      relatedKeywords: [],
      keyword,
    };
  } catch (error) {
    throw error;
  }
}

