import { SearchResult, SearchHighlight } from '../types/memo';

// テキスト内の検索クエリをハイライト情報として抽出
export function searchInText(text: string, query: string): SearchResult {
  if (!query.trim()) {
    return {
      query,
      highlights: [],
      matchCount: 0
    };
  }

  const normalizedQuery = query.toLowerCase();
  const normalizedText = text.toLowerCase();
  const highlights: SearchHighlight[] = [];
  
  let startIndex = 0;
  let matchCount = 0;

  while (true) {
    const index = normalizedText.indexOf(normalizedQuery, startIndex);
    if (index === -1) break;

    highlights.push({
      start: index,
      end: index + query.length,
      text: text.substring(index, index + query.length)
    });

    matchCount++;
    startIndex = index + query.length;
  }

  return {
    query,
    highlights,
    matchCount
  };
}

// ハイライト情報を元にテキストをReactエレメント用に分割
export function splitTextWithHighlights(
  text: string, 
  highlights: SearchHighlight[]
): Array<{ text: string; isHighlight: boolean; key: string }> {
  if (highlights.length === 0) {
    return [{ text, isHighlight: false, key: '0' }];
  }

  const parts: Array<{ text: string; isHighlight: boolean; key: string }> = [];
  let lastIndex = 0;

  // ハイライト位置でソート
  const sortedHighlights = [...highlights].sort((a, b) => a.start - b.start);

  sortedHighlights.forEach((highlight, index) => {
    // ハイライト前の通常テキスト
    if (highlight.start > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, highlight.start),
        isHighlight: false,
        key: `normal-${index}`
      });
    }

    // ハイライト部分
    parts.push({
      text: text.substring(highlight.start, highlight.end),
      isHighlight: true,
      key: `highlight-${index}`
    });

    lastIndex = highlight.end;
  });

  // 最後のハイライト後の通常テキスト
  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      isHighlight: false,
      key: `normal-end`
    });
  }

  return parts;
}

// 複数クエリでの検索（AND検索）
export function searchMultipleQueries(text: string, queries: string[]): SearchResult {
  const allHighlights: SearchHighlight[] = [];
  let totalMatches = 0;

  queries.forEach(query => {
    const result = searchInText(text, query);
    allHighlights.push(...result.highlights);
    totalMatches += result.matchCount;
  });

  // 重複を除去し、位置でソート
  const uniqueHighlights = allHighlights
    .filter((highlight, index, array) => 
      array.findIndex(h => h.start === highlight.start && h.end === highlight.end) === index
    )
    .sort((a, b) => a.start - b.start);

  return {
    query: queries.join(' '),
    highlights: uniqueHighlights,
    matchCount: totalMatches
  };
}

// 正規表現での検索
export function searchWithRegex(text: string, pattern: string, flags: string = 'gi'): SearchResult {
  const highlights: SearchHighlight[] = [];
  let matchCount = 0;

  try {
    const regex = new RegExp(pattern, flags);
    let match;

    while ((match = regex.exec(text)) !== null) {
      highlights.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0]
      });
      matchCount++;

      // 無限ループを防ぐ
      if (!flags.includes('g')) break;
    }
  } catch (error) {
    console.warn('正規表現エラー:', error);
    return searchInText(text, pattern);
  }

  return {
    query: pattern,
    highlights,
    matchCount
  };
}

// 検索結果のコンテキストを取得（周辺テキストを含む）
export function getSearchContext(
  text: string, 
  highlight: SearchHighlight, 
  contextLength: number = 50
): { before: string; match: string; after: string } {
  const start = Math.max(0, highlight.start - contextLength);
  const end = Math.min(text.length, highlight.end + contextLength);

  return {
    before: text.substring(start, highlight.start),
    match: text.substring(highlight.start, highlight.end),
    after: text.substring(highlight.end, end)
  };
}

// ファジー検索（類似文字列検索）
export function fuzzySearch(text: string, query: string, threshold: number = 0.6): SearchResult {
  if (!query.trim()) {
    return { query, highlights: [], matchCount: 0 };
  }

  const words = text.split(/\s+/);
  const queryLower = query.toLowerCase();
  const highlights: SearchHighlight[] = [];
  let currentIndex = 0;
  let matchCount = 0;

  words.forEach(word => {
    const wordLower = word.toLowerCase();
    const similarity = calculateStringSimilarity(wordLower, queryLower);
    
    if (similarity >= threshold) {
      highlights.push({
        start: currentIndex,
        end: currentIndex + word.length,
        text: word
      });
      matchCount++;
    }
    
    currentIndex += word.length + 1; // +1 for space
  });

  return {
    query,
    highlights,
    matchCount
  };
}

// 文字列の類似度を計算（Levenshtein距離ベース）
function calculateStringSimilarity(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;

  if (len1 === 0) return len2 === 0 ? 1 : 0;
  if (len2 === 0) return 0;

  const matrix: number[][] = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(0));

  for (let i = 0; i <= len1; i++) matrix[i][0] = i;
  for (let j = 0; j <= len2; j++) matrix[0][j] = j;

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  const maxLength = Math.max(len1, len2);
  const distance = matrix[len1][len2];
  
  return (maxLength - distance) / maxLength;
}