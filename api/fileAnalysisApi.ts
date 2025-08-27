import {
  AnalyzeFileRequest,
  AnalyzeFileResponse,
  TagItem,
} from "../types/memo";

// FastAPIサーバーのエンドポイントURL
const API_BASE_URL = "http://127.0.0.1:8000";

/**
 * ファイルをFastAPIサーバーに送信して分析結果を受け取る関数
 * @param request - アップロードするファイルを含むリクエストオブジェクト
 * @returns 分析結果のPromise
 */
export const analyzeFile = async (
  request: AnalyzeFileRequest
): Promise<AnalyzeFileResponse> => {
  const formData = new FormData();
  formData.append("file", request.file);

  try {
    const response = await fetch(`${API_BASE_URL}/analyze_file/`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ detail: "サーバーとの通信に失敗しました。" }));
      throw new Error(errorData.detail || `サーバーエラー: ${response.status}`);
    }

    const data: AnalyzeFileResponse = await response.json();
    return data;
  } catch (error) {
    console.error("ファイル分析APIの呼び出し中にエラーが発生しました:", error);
    throw error;
  }
};

/**
 * サーバーから現在のナレッジベース（タグの全リスト）を取得する関数
 * @returns タグアイテムの配列のPromise
 */
export const getKnowledgeBase = async (): Promise<TagItem[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/knowledge_base/`);

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ detail: "ナレッジベースの取得に失敗しました。" }));
      throw new Error(errorData.detail || `サーバーエラー: ${response.status}`);
    }

    const data: TagItem[] = await response.json();
    return data;
  } catch (error) {
    console.error("ナレッジベースの取得中にエラーが発生しました:", error);
    throw error;
  }
};

/**
 * 指定された文書ベクトルとナレッジベースを基に、類似度の高いタグを提案する関数
 * @param documentVector - 分析対象文書のベクトル
 * @param knowledgeBase - 比較対象となるタグ情報の配列
 * @param threshold - 類似度とみなすしきい値 (0から1の間)
 * @returns 提案タグと類似度の配列
 */
export const getSuggestedTags = (
  documentVector: number[],
  knowledgeBase: TagItem[],
  threshold: number = 0.3
): { tag: string; similarity: number }[] => {
  if (!documentVector || knowledgeBase.length === 0) {
    return [];
  }

  const suggestions = knowledgeBase
    .map((item) => {
      try {
        // item.vectorが存在し、配列であることを確認
        if (!item.vector || !Array.isArray(item.vector)) {
          console.warn(`タグ '${item.tag}' に有効なベクトルがありません。`);
          return { tag: item.tag, similarity: 0 };
        }
        const similarity = calculateCosineSimilarity(
          documentVector,
          item.vector
        );
        return { tag: item.tag, similarity };
      } catch (error) {
        console.warn(`ベクトル類似度計算エラー (${item.tag}):`, error);
        return { tag: item.tag, similarity: 0 };
      }
    })
    .filter((suggestion) => suggestion.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 10); // 上位10件までを返す

  return suggestions;
};

/**
 * 2つのベクトル間のコサイン類似度を計算するヘルパー関数
 * @param vectorA - ベクトルA
 * @param vectorB - ベクトルB
 * @returns コサイン類似度 (0から1)
 */
function calculateCosineSimilarity(
  vectorA: number[],
  vectorB: number[]
): number {
  if (vectorA.length !== vectorB.length) {
    // 開発中に気づきやすいようにエラーを投げる
    throw new Error("ベクトルの次元が一致しません");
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
    return 0; // ゼロ除算を避ける
  }

  return dotProduct / (normA * normB);
}
