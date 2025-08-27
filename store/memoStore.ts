import { create } from 'zustand';
import { Memo } from '../types/memo';
import { memoApi } from '../api/memoApi';

interface MemoStore {
  // 状態
  memos: Memo[];
  currentMemo: Memo | null;
  isLoading: boolean;
  error: string | null;

  // アクション
  fetchMemos: () => Promise<void>;
  selectMemo: (id: string) => Promise<void>;
  createMemoFromFile: (file: File) => Promise<string>;
  createMemo: (title: string, content?: string) => Promise<string>;
  updateMemo: (id: string, updates: Partial<Memo>) => Promise<void>;
  deleteMemo: (id: string) => Promise<void>;
  addFileToMemo: (memoId: string, files: File[]) => Promise<void>;
  removeFileFromMemo: (memoId: string, fileId: string) => Promise<void>;
  clearError: () => void;
  clearCurrentMemo: () => void;
}

export const useMemoStore = create<MemoStore>((set, get) => ({
  // 初期状態
  memos: [],
  currentMemo: null,
  isLoading: false,
  error: null,

  // メモ一覧取得
  fetchMemos: async () => {
    try {
      set({ isLoading: true, error: null });
      const memos = await memoApi.fetchMemos();
      set({ memos, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'メモの取得に失敗しました',
        isLoading: false 
      });
    }
  },

  // メモ選択
  selectMemo: async (id: string) => {
    try {
      set({ isLoading: true, error: null });
      const memo = await memoApi.fetchMemo(id);
      set({ currentMemo: memo, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'メモの取得に失敗しました',
        isLoading: false 
      });
    }
  },

  // ファイルからメモ作成
  createMemoFromFile: async (file: File) => {
    try {
      set({ error: null });
      const memo = await memoApi.createMemoFromFile(file);
      
      // 作成されたメモをリストに追加または更新
      const { memos } = get();
      const existingIndex = memos.findIndex(m => m.id === memo.id);
      
      if (existingIndex >= 0) {
        // 既存のメモを更新（処理ステータスの更新など）
        const updatedMemos = [...memos];
        updatedMemos[existingIndex] = memo;
        set({ memos: updatedMemos });
      } else {
        // 新しいメモを追加
        set({ memos: [memo, ...memos] });
      }
      
      return memo.id;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'ファイルからのメモ作成に失敗しました'
      });
      throw error;
    }
  },

  // 手動メモ作成
  createMemo: async (title: string, content: string = '') => {
    try {
      set({ error: null });
      const memoId = await memoApi.createMemo(title, content);
      
      // 新しいメモを取得してリストに追加
      const memo = await memoApi.fetchMemo(memoId);
      if (memo) {
        const { memos } = get();
        set({ memos: [memo, ...memos] });
      }
      
      return memoId;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'メモの作成に失敗しました'
      });
      throw error;
    }
  },

  // メモ更新
  updateMemo: async (id: string, updates: Partial<Memo>) => {
    try {
      set({ error: null });
      const updatedMemo = await memoApi.updateMemo(id, updates);
      
      const { memos, currentMemo } = get();
      
      // リスト内のメモを更新
      const updatedMemos = memos.map(memo => 
        memo.id === id ? updatedMemo : memo
      );
      set({ memos: updatedMemos });
      
      // 現在選択中のメモも更新
      if (currentMemo && currentMemo.id === id) {
        set({ currentMemo: updatedMemo });
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'メモの更新に失敗しました'
      });
      throw error;
    }
  },

  // メモ削除
  deleteMemo: async (id: string) => {
    try {
      set({ error: null });
      await memoApi.deleteMemo(id);
      
      const { memos, currentMemo } = get();
      
      // リストからメモを削除
      const filteredMemos = memos.filter(memo => memo.id !== id);
      set({ memos: filteredMemos });
      
      // 現在選択中のメモがあればクリア
      if (currentMemo && currentMemo.id === id) {
        set({ currentMemo: null });
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'メモの削除に失敗しました'
      });
      throw error;
    }
  },

  // ファイル添付
  addFileToMemo: async (memoId: string, files: File[]) => {
    try {
      set({ error: null });
      await memoApi.addFileToMemo(memoId, files);
      
      // メモを再取得して更新
      const updatedMemo = await memoApi.fetchMemo(memoId);
      if (updatedMemo) {
        const { memos, currentMemo } = get();
        
        const updatedMemos = memos.map(memo => 
          memo.id === memoId ? updatedMemo : memo
        );
        set({ memos: updatedMemos });
        
        if (currentMemo && currentMemo.id === memoId) {
          set({ currentMemo: updatedMemo });
        }
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'ファイルの添付に失敗しました'
      });
      throw error;
    }
  },

  // ファイル削除
  removeFileFromMemo: async (memoId: string, fileId: string) => {
    try {
      set({ error: null });
      await memoApi.removeFileFromMemo(memoId, fileId);
      
      // メモを再取得して更新
      const updatedMemo = await memoApi.fetchMemo(memoId);
      if (updatedMemo) {
        const { memos, currentMemo } = get();
        
        const updatedMemos = memos.map(memo => 
          memo.id === memoId ? updatedMemo : memo
        );
        set({ memos: updatedMemos });
        
        if (currentMemo && currentMemo.id === memoId) {
          set({ currentMemo: updatedMemo });
        }
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'ファイルの削除に失敗しました'
      });
      throw error;
    }
  },

  // エラーのクリア
  clearError: () => set({ error: null }),

  // 現在のメモをクリア
  clearCurrentMemo: () => set({ currentMemo: null })
}));