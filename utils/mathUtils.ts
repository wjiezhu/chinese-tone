// Linear Interpolation to resize array to target length
export const interpolateArray = (data: number[], targetLength: number): number[] => {
  if (data.length === 0) return new Array(targetLength).fill(0);
  
  const newData = new Array(targetLength);
  const factor = (data.length - 1) / (targetLength - 1);
  
  for (let i = 0; i < targetLength; i++) {
    const idx = i * factor;
    const lowerIdx = Math.floor(idx);
    const upperIdx = Math.min(Math.ceil(idx), data.length - 1);
    const weight = idx - lowerIdx;
    
    if (lowerIdx === upperIdx) {
      newData[i] = data[lowerIdx];
    } else {
      newData[i] = data[lowerIdx] * (1 - weight) + data[upperIdx] * weight;
    }
  }
  return newData;
};

// 1. Log-Normalization
export const normalizePitch = (data: number[]): number[] => {
    const voiced = data.filter(d => d > 0);
    if (voiced.length < 2) return [];

    const logData = voiced.map(f => 12 * Math.log2(f / 50));
    const min = Math.min(...logData);
    const max = Math.max(...logData);
    const range = max - min;
    
    if (range < 1) return logData.map(() => 50);

    return logData.map(d => ((d - min) / range) * 100);
}

// Helper: Cosine Similarity
const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
    if (vecA.length !== vecB.length || vecA.length === 0) return 0;
    
    let dotProduct = 0;
    let magA = 0;
    let magB = 0;
    
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        magA += vecA[i] * vecA[i];
        magB += vecB[i] * vecB[i];
    }
    
    magA = Math.sqrt(magA);
    magB = Math.sqrt(magB);
    
    if (magA === 0 || magB === 0) return 0;
    return dotProduct / (magA * magB);
};

// Moving Average
export const smoothArray = (data: number[], windowSize: number = 5): number[] => {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - windowSize); j <= Math.min(data.length - 1, i + windowSize); j++) {
      sum += data[j];
      count++;
    }
    result.push(sum / count);
  }
  return result;
};

// --- NEW ALGORITHM: Segmented Evaluation ---

/**
 * Evaluate pronunciation by segmenting the pitch contour into characters.
 * Implements "Segmented Alignment" and "Local Discrepancy Detection".
 * 
 * @param userCurve Normalized user pitch array
 * @param refCurve Standard pitch array (usually 100 points)
 * @param charCount Number of Hanzi characters in the sentence (N)
 */
export const evaluateSegmentedPronunciation = (
    userCurve: number[], 
    refCurve: number[], 
    charCount: number
): { totalScore: number, segmentScores: number[] } => {
    
    if (charCount <= 0) return { totalScore: 0, segmentScores: [] };

    // 1. Linear Resampling (Alignment)
    // Force user curve to match reference length (100 points)
    const alignedUser = interpolateArray(userCurve, refCurve.length);
    const totalPoints = refCurve.length;
    
    // Calculate segment size (points per character)
    const segmentSize = Math.floor(totalPoints / charCount);
    const segmentScores: number[] = [];

    // 2. Process each segment (Syllable/Character)
    for (let i = 0; i < charCount; i++) {
        const startIdx = i * segmentSize;
        // Handle last segment potentially being slightly larger due to rounding
        const endIdx = (i === charCount - 1) ? totalPoints : (i + 1) * segmentSize;
        
        const refSegment = refCurve.slice(startIdx, endIdx);
        
        // 3. Local Discrepancy Detection with Tolerance (Simplified Local DTW)
        // Instead of strictly comparing [start, end], we slide the user window 
        // by +/- 10% of the segment length to find the best local match.
        // This handles slight timing offsets (e.g., user started saying the word 50ms late).
        
        let maxSimilarity = 0;
        const tolerance = Math.floor(segmentSize * 0.15); // 15% tolerance window
        
        // Slide window
        for (let shift = -tolerance; shift <= tolerance; shift++) {
            const uStart = startIdx + shift;
            const uEnd = endIdx + shift;
            
            // Boundary checks
            if (uStart < 0 || uEnd > alignedUser.length) continue;
            
            const userSegment = alignedUser.slice(uStart, uEnd);
            
            // Ensure lengths match for cosine sim (trim if necessary)
            if (userSegment.length !== refSegment.length) continue;

            const sim = cosineSimilarity(userSegment, refSegment);
            if (sim > maxSimilarity) maxSimilarity = sim;
        }
        
        // Map Cosine (-1 to 1) to Score (0 to 100)
        // Cosine of pitch vectors (all positive) is usually 0.8 to 1.0 for good matches.
        // We use a power function to penalize discrepancies more heavily.
        // If Sim = 0.95 -> Score ~ 90. Sim = 0.8 -> Score ~ 64.
        const score = Math.max(0, Math.pow(maxSimilarity, 4) * 100);
        
        segmentScores.push(Math.floor(score));
    }

    // 4. Total Score = Average of segment scores
    const totalScore = Math.floor(
        segmentScores.reduce((sum, s) => sum + s, 0) / charCount
    );

    return { totalScore, segmentScores };
};