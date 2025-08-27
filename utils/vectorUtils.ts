// コサイン類似度を計算する関数
export function calculateCosineSimilarity(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error('ベクトルの次元が一致しません');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    normA += vectorA[i] * vectorA[i];
    normB += vectorB[i] * vectorB[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

// ユークリッド距離を計算する関数
export function calculateEuclideanDistance(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error('ベクトルの次元が一致しません');
  }

  let sum = 0;
  for (let i = 0; i < vectorA.length; i++) {
    const diff = vectorA[i] - vectorB[i];
    sum += diff * diff;
  }

  return Math.sqrt(sum);
}

// ベクトル類似度をスコアに変換（0-1の範囲）
export function vectorSimilarityToScore(vectorA: number[], vectorB: number[]): number {
  try {
    return calculateCosineSimilarity(vectorA, vectorB);
  } catch (error) {
    console.warn('ベクトル類似度計算エラー:', error);
    return 0;
  }
}

// 複数のベクトルから最も類似度の高いものを見つける
export function findMostSimilarVector(
  targetVector: number[],
  vectorList: { id: string; vector: number[] }[]
): { id: string; similarity: number } | null {
  if (!targetVector || vectorList.length === 0) {
    return null;
  }

  let maxSimilarity = -1;
  let mostSimilarId = '';

  vectorList.forEach(({ id, vector }) => {
    const similarity = vectorSimilarityToScore(targetVector, vector);
    if (similarity > maxSimilarity) {
      maxSimilarity = similarity;
      mostSimilarId = id;
    }
  });

  return maxSimilarity > 0 ? { id: mostSimilarId, similarity: maxSimilarity } : null;
}

// ドキュメントベクトル同士の類似度行列を計算
export function calculateSimilarityMatrix(vectors: number[][]): number[][] {
  const n = vectors.length;
  const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1.0;
      } else {
        const similarity = vectorSimilarityToScore(vectors[i], vectors[j]);
        matrix[i][j] = similarity;
        matrix[j][i] = similarity;
      }
    }
  }

  return matrix;
}

// モックベクトルを生成する関数（開発・テスト用）
export function generateMockVector(dimension: number = 384): number[] {
  const vector: number[] = [];
  for (let i = 0; i < dimension; i++) {
    // -1から1の間の正規分布に近い値を生成
    vector.push((Math.random() - 0.5) * 2);
  }
  
  // 正規化
  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  return vector.map(val => val / norm);
}

// タグと内容の関連性を考慮したベクトルを生成（モック）
export function generateTagRelevantMockVector(content: string, tag: string): number[] {
  const baseVector = generateMockVector();
  
  // 内容とタグのキーワードマッチングで調整
  const contentLower = content.toLowerCase();
  const tagLower = tag.toLowerCase();
  
  let relevanceBoost = 0;
  if (contentLower.includes(tagLower)) {
    relevanceBoost = 0.3;
  } else if (contentLower.includes('技術') && tagLower.includes('技術')) {
    relevanceBoost = 0.2;
  } else if (contentLower.includes('ビジネス') && tagLower.includes('ビジネス')) {
    relevanceBoost = 0.2;
  }
  
  // ベクトルの最初の数次元に関連性を反映
  for (let i = 0; i < Math.min(10, baseVector.length); i++) {
    baseVector[i] += relevanceBoost * (Math.random() - 0.5);
  }
  
  // 再正規化
  const norm = Math.sqrt(baseVector.reduce((sum, val) => sum + val * val, 0));
  return baseVector.map(val => val / norm);
}