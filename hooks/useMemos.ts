import { useState, useCallback, useMemo } from 'react';
import { Memo, MemoGroup, AttachedFile } from '../types/memo';

// モックデータ
const initialMemos: Memo[] = [
  {
    id: '1',
    title: 'React開発メモ',
    content: '# React開発について\n\nReactの状態管理について学んだことをメモ。\n\n## 重要なポイント\n\n* **useState** と **useEffect** の使い分けが重要\n* コンポーネントの再レンダリングを理解する\n* カスタムフックでロジックを分離\n\n```javascript\nconst [state, setState] = useState(initialValue);\n```',
    tags: ['React', 'JavaScript', 'フロントエンド', '学習'],
    attachedFiles: [],
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
  {
    id: '2',
    title: 'TypeScript型定義',
    content: '# TypeScript型システム\n\n## インターフェース vs Type Alias\n\nTypeScriptでインターフェースとtype aliasの違いについて。\n\n* **Interface**: 拡張可能、宣言の統合が可能\n* **Type Alias**: ユニオン型、プリミティブ型のエイリアスに適している\n\n> 拡張可能性を考慮して選択することが重要',
    tags: ['TypeScript', 'JavaScript', '開発', '型システム'],
    attachedFiles: [],
    createdAt: new Date('2024-01-16'),
    updatedAt: new Date('2024-01-16'),
  },
  {
    id: '3',
    title: 'データベース設計',
    content: '# PostgreSQLデータベース設計\n\n## 設計原則\n\n1. 正規化の適切な適用\n2. パフォーマンスとの兼ね合い\n3. インデックス戦略\n\n```sql\nCREATE TABLE users (\n  id SERIAL PRIMARY KEY,\n  email VARCHAR(255) UNIQUE NOT NULL\n);\n```',
    tags: ['データベース', 'PostgreSQL', '設計', 'バックエンド'],
    attachedFiles: [],
    createdAt: new Date('2024-01-17'),
    updatedAt: new Date('2024-01-17'),
  },
  {
    id: '4',
    title: 'API設計パターン',
    content: '# RESTful API設計\n\n## 設計原則\n\n* **リソース指向**: URLはリソースを表現\n* **HTTPメソッド**: 操作を適切に使い分け\n* **ステータスコード**: 適切なレスポンス\n\n## エンドポイント例\n\n```\nGET /api/users       # ユーザー一覧\nGET /api/users/123   # 特定ユーザー\nPOST /api/users      # ユーザー作成\n```',
    tags: ['API', 'REST', '設計', 'バックエンド'],
    attachedFiles: [],
    createdAt: new Date('2024-01-18'),
    updatedAt: new Date('2024-01-18'),
  },
];

export function useMemos() {
  const [memos, setMemos] = useState<Memo[]>(initialMemos);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.6); // 類似度閾値

  // 全てのタグを取得
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    memos.forEach(memo => memo.tags.forEach(tag => tags.add(tag)));
    return Array.from(tags).sort();
  }, [memos]);

  // フィルタリングされたメモ
  const filteredMemos = useMemo(() => {
    return memos.filter(memo => {
      const matchesQuery = searchQuery === '' || 
        memo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        memo.content.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesTags = selectedTags.length === 0 ||
        selectedTags.every(tag => memo.tags.includes(tag));
      
      return matchesQuery && matchesTags;
    });
  }, [memos, searchQuery, selectedTags]);

  // 類似メモのグルーピング（類似度閾値を考慮）
  const memoGroups = useMemo(() => {
    const groups: MemoGroup[] = [];
    const processedMemos = new Set<string>();

    filteredMemos.forEach(memo => {
      if (processedMemos.has(memo.id)) return;

      const similarMemos = [memo];
      processedMemos.add(memo.id);

      // 共通タグ数で類似度を簡易計算
      filteredMemos.forEach(otherMemo => {
        if (otherMemo.id !== memo.id && !processedMemos.has(otherMemo.id)) {
          const commonTags = memo.tags.filter(tag => otherMemo.tags.includes(tag));
          const totalTags = new Set([...memo.tags, ...otherMemo.tags]).size;
          const similarity = commonTags.length / totalTags;
          
          if (similarity >= similarityThreshold) {
            similarMemos.push(otherMemo);
            processedMemos.add(otherMemo.id);
          }
        }
      });

      if (similarMemos.length > 1) {
        groups.push({
          id: `group-${memo.id}`,
          name: `${memo.tags[0] || 'その他'}関連`,
          memos: similarMemos,
          avgSimilarity: 0.8, // 仮の類似度
        });
      } else {
        groups.push({
          id: `single-${memo.id}`,
          name: memo.title,
          memos: similarMemos,
          avgSimilarity: 1.0,
        });
      }
    });

    return groups;
  }, [filteredMemos, similarityThreshold]);

  const addMemo = useCallback((title: string, content: string = '') => {
    const newMemo: Memo = {
      id: Date.now().toString(),
      title,
      content,
      tags: [], // 実際の実装ではLLMで自動生成
      attachedFiles: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setMemos(prev => [newMemo, ...prev]);
    return newMemo.id; // IDを返すようにして、詳細編集で使用
  }, []);

  const createMemo = useCallback((title: string) => {
    return addMemo(title, '');
  }, [addMemo]);

  const updateMemo = useCallback((id: string, updates: Partial<Memo>) => {
    setMemos(prev => prev.map(memo => 
      memo.id === id 
        ? { ...memo, ...updates, updatedAt: new Date() }
        : memo
    ));
  }, []);

  const deleteMemo = useCallback((id: string) => {
    setMemos(prev => prev.filter(memo => memo.id !== id));
  }, []);

  const toggleTag = useCallback((tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  }, []);

  const addFileToMemo = useCallback((memoId: string, files: AttachedFile[]) => {
    setMemos(prev => prev.map(memo => 
      memo.id === memoId 
        ? { 
            ...memo, 
            attachedFiles: [...memo.attachedFiles, ...files],
            updatedAt: new Date()
          }
        : memo
    ));
  }, []);

  const removeFileFromMemo = useCallback((memoId: string, fileId: string) => {
    setMemos(prev => prev.map(memo => 
      memo.id === memoId 
        ? { 
            ...memo, 
            attachedFiles: memo.attachedFiles.filter(file => file.id !== fileId),
            updatedAt: new Date()
          }
        : memo
    ));
  }, []);

  return {
    memos: filteredMemos,
    allMemos: memos, // フィルタされていない全メモ
    memoGroups,
    allTags,
    selectedTags,
    searchQuery,
    similarityThreshold,
    setSearchQuery,
    setSimilarityThreshold,
    toggleTag,
    addMemo,
    createMemo,
    updateMemo,
    deleteMemo,
    addFileToMemo,
    removeFileFromMemo,
  };
}