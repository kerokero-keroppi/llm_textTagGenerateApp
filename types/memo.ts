export interface AttachedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  uploadedAt: Date;
  extractedContent?: string; // ファイルから抽出されたテキストコンテンツ
}

export interface Memo {
  id: string;
  title: string;
  originalFileName: string; // アップロードされた元のファイル名
  extractedContent: string; // ファイルから抽出されたコンテンツ
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  attachedFiles: AttachedFile[];
  aiGenerated: boolean; // AIによって生成されたタグかどうか
  processingStatus: 'pending' | 'processing' | 'completed' | 'error'; // 処理ステータス
  fileType: 'txt' | 'md' | 'docx' | 'pdf' | 'unknown'; // ファイルタイプ
  documentVector?: number[]; // ドキュメントのベクトル埋め込み
}

export interface MemoGroup {
  id: string;
  representative: Memo;
  memos: Memo[];
  averageSimilarity: number;
  tags: string[];
  vectorSimilarity?: number; // ベクトルベースの類似度
}

// FastAPI連携用の型定義
export interface AnalyzeFileRequest {
  file: File;
}

export interface TagItem {
  tag: string;
  definition: string;
  examples: string[];
  vector: number[]; // タグのベクトル埋め込み
}

export interface AnalyzeFileResponse {
  final_tags: string[];
  updated_knowledge_base: TagItem[];
  document_vector: number[]; // ドキュメントのベクトル埋め込み
}

export interface KnowledgeBase {
  items: TagItem[];
}

// ベクトル類似度計算のユーティリティ型
export interface VectorSimilarity {
  tag: string;
  similarity: number;
}

// 検索結果のハイライト情報
export interface SearchHighlight {
  start: number;
  end: number;
  text: string;
}

export interface SearchResult {
  query: string;
  highlights: SearchHighlight[];
  matchCount: number;
}