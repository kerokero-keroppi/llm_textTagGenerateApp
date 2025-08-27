import { Memo } from '../types/memo';
import { analyzeFile } from './fileAnalysisApi';
import { generateMockVector } from '../utils/vectorUtils';

// モックデータ（ベクトル付き）
const mockMemos: Memo[] = [
  {
    id: '1',
    title: 'プロジェクト要件定義書',
    originalFileName: 'project_requirements.docx',
    extractedContent: 'プロジェクトの要件定義について...\n\n1. 概要\n新しいWebアプリケーションの開発に関する要件を定義する。\n\n2. 機能要件\n- ユーザー認証機能\n- データベース連携\n- API実装\n\n3. 非機能要件\n- パフォーマンス\n- セキュリティ\n- 可用性',
    tags: ['技術文書', '仕様書'],
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
    attachedFiles: [],
    aiGenerated: true,
    processingStatus: 'completed',
    fileType: 'docx',
    documentVector: generateMockVector()
  },
  {
    id: '2',
    title: 'マーケティング戦略レポート',
    originalFileName: 'marketing_strategy.pdf',
    extractedContent: '2024年度のマーケティング戦略について...\n\n市場分析結果：\n- ターゲット顧客層の明確化\n- 競合他社の動向調査\n- 新規顧客獲得戦略\n\n施策内容：\n- デジタルマーケティング強化\n- コンテンツマーケティング\n- SNS活用戦略',
    tags: ['ビジネス', 'マーケティング'],
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10'),
    attachedFiles: [],
    aiGenerated: true,
    processingStatus: 'completed',
    fileType: 'pdf',
    documentVector: generateMockVector()
  },
  {
    id: '3',
    title: 'チーム定例会議議事録',
    originalFileName: 'team_meeting_notes.md',
    extractedContent: '# チーム定例会議議事録\n\n**日時:** 2024年1月12日 10:00-11:00\n**参加者:** 田中、佐藤、鈴木\n\n## 議題\n1. プロジェクト進捗確認\n2. 課題の共有と解決策検討\n3. 次週のスケジュール調整\n\n## 決定事項\n- API開発を優先的に進める\n- テストケースの作成を来週までに完了',
    tags: ['議事録', 'プロジェクト管理'],
    createdAt: new Date('2024-01-12'),
    updatedAt: new Date('2024-01-12'),
    attachedFiles: [],
    aiGenerated: true,
    processingStatus: 'completed',
    fileType: 'md',
    documentVector: generateMockVector()
  }
];

let memoStorage = [...mockMemos];

export const memoApi = {
  // メモ一覧取得
  async fetchMemos(): Promise<Memo[]> {
    await new Promise(resolve => setTimeout(resolve, 500)); // APIコールをシミュレート
    return [...memoStorage];
  },

  // メモ詳細取得
  async fetchMemo(id: string): Promise<Memo | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return memoStorage.find(memo => memo.id === id) || null;
  },

  // ファイルアップロードによるメモ作成
  async createMemoFromFile(file: File): Promise<Memo> {
    try {
      // まず処理中のメモを作成
      const pendingMemo: Memo = {
        id: Date.now().toString(),
        title: file.name,
        originalFileName: file.name,
        extractedContent: '',
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        attachedFiles: [{
          id: Date.now().toString() + '_file',
          name: file.name,
          size: file.size,
          type: file.type,
          uploadedAt: new Date()
        }],
        aiGenerated: false,
        processingStatus: 'processing',
        fileType: this.getFileType(file.name),
        documentVector: undefined
      };

      memoStorage.push(pendingMemo);

      try {
        // ファイル分析API呼び出し
        const analysisResult = await analyzeFile({ file });
        
        // ファイル内容を読み取り
        const extractedContent = await this.extractFileContent(file);
        
        // メモを更新
        const updatedMemo: Memo = {
          ...pendingMemo,
          extractedContent,
          tags: analysisResult.final_tags,
          aiGenerated: true,
          processingStatus: 'completed',
          updatedAt: new Date(),
          documentVector: analysisResult.document_vector
        };
        
        const index = memoStorage.findIndex(memo => memo.id === pendingMemo.id);
        if (index !== -1) {
          memoStorage[index] = updatedMemo;
        }
        
        return updatedMemo;
        
      } catch (error) {
        // エラー時はステータスを更新
        const errorMemo = { ...pendingMemo, processingStatus: 'error' as const };
        const index = memoStorage.findIndex(memo => memo.id === pendingMemo.id);
        if (index !== -1) {
          memoStorage[index] = errorMemo;
        }
        throw error;
      }
      
    } catch (error) {
      console.error('ファイルからのメモ作成エラー:', error);
      throw new Error('ファイルの処理中にエラーが発生しました');
    }
  },

  // ファイル内容抽出のヘルパー
  async extractFileContent(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('ファイル読み込みエラー'));
      reader.readAsText(file);
    });
  },

  // ファイルタイプ判定
  getFileType(filename: string): 'txt' | 'md' | 'docx' | 'pdf' | 'unknown' {
    const extension = filename.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'txt': return 'txt';
      case 'md': return 'md';
      case 'docx': return 'docx';
      case 'pdf': return 'pdf';
      default: return 'unknown';
    }
  },

  // メモ更新
  async updateMemo(id: string, updates: Partial<Memo>): Promise<Memo> {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const index = memoStorage.findIndex(memo => memo.id === id);
    if (index === -1) {
      throw new Error('メモが見つかりません');
    }

    const updatedMemo = {
      ...memoStorage[index],
      ...updates,
      updatedAt: new Date()
    };
    
    memoStorage[index] = updatedMemo;
    return updatedMemo;
  },

  // メモ削除
  async deleteMemo(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    memoStorage = memoStorage.filter(memo => memo.id !== id);
  },

  // 簡易メモ作成（手動入力用）
  async createMemo(title: string, content: string = ''): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const newMemo: Memo = {
      id: Date.now().toString(),
      title,
      originalFileName: '',
      extractedContent: content,
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      attachedFiles: [],
      aiGenerated: false,
      processingStatus: 'completed',
      fileType: 'unknown',
      documentVector: generateMockVector()
    };
    
    memoStorage.push(newMemo);
    return newMemo.id;
  },

  // ファイル添付
  async addFileToMemo(memoId: string, files: File[]): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const memo = memoStorage.find(m => m.id === memoId);
    if (!memo) {
      throw new Error('メモが見つかりません');
    }

    const newFiles = files.map(file => ({
      id: Date.now().toString() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date()
    }));

    memo.attachedFiles.push(...newFiles);
    memo.updatedAt = new Date();
  },

  // ファイル削除
  async removeFileFromMemo(memoId: string, fileId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const memo = memoStorage.find(m => m.id === memoId);
    if (!memo) {
      throw new Error('メモが見つかりません');
    }

    memo.attachedFiles = memo.attachedFiles.filter(file => file.id !== fileId);
    memo.updatedAt = new Date();
  }
};