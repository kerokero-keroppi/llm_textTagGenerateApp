import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Memo } from '../types/memo';
import { motion, AnimatePresence } from 'motion/react';
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Code,
  Quote,
  FileText,
  Image,
  Paperclip,
  Link2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code2,
  Search,
  Sparkles,
  Zap,
  MoreHorizontal,
  Brain,
  FileEdit,
  Plus,
  Upload,
  X,
  Check,
  Copy,
  Trash2,
  GripVertical,
  MoreVertical,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  ChevronDown,
  Replace,
  ArrowDown as Insert,
  RotateCcw,
  Undo2,
  Redo2,
  Table,
  Sigma,
  Minus,
  ChevronRight,
  AlertTriangle,
  Info,
  Lightbulb,
  MessageSquare,
  Hash
} from 'lucide-react';

interface WYSIWYGEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  allMemos?: Memo[];
  onOpenMemo?: (memoId: string) => void;
  onCreateMemo?: (title: string) => string;
  onAddFiles?: (files: File[]) => void;
}

interface BlockData {
  id: string;
  type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'list' | 'quote' | 'code' | 'image' | 'file' | 'table' | 'math' | 'divider' | 'toggle' | 'callout';
  content: string;
  element?: HTMLElement;
}

interface SlashCommand {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string[];
  category: 'basic' | 'media' | 'advanced' | 'other';
  blockType: BlockData['type'];
  placeholder: string;
}

interface AIFunction {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  action: (text: string) => Promise<string>;
}

interface AIResult {
  original: string;
  result: string;
  position: { x: number; y: number };
  selection: { start: number; end: number };
}

export function WYSIWYGEditor({
  value,
  onChange,
  placeholder,
  autoFocus,
  allMemos = [],
  onOpenMemo,
  onCreateMemo,
  onAddFiles
}: WYSIWYGEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [blocks, setBlocks] = useState<BlockData[]>([]);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [showBlockMenu, setShowBlockMenu] = useState(false);
  const [blockMenuPosition, setBlockMenuPosition] = useState({ x: 0, y: 0 });
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ x: 0, y: 0 });
  const [slashFilter, setSlashFilter] = useState('');
  const [currentSlashBlockId, setCurrentSlashBlockId] = useState<string | null>(null);
  const [showUnifiedToolbar, setShowUnifiedToolbar] = useState(false);
  const [showAIMenu, setShowAIMenu] = useState(false);
  const [unifiedToolbarPosition, setUnifiedToolbarPosition] = useState({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState('');
  const [showPageLinkSearch, setShowPageLinkSearch] = useState(false);
  const [pageLinkSearchTerm, setPageLinkSearchTerm] = useState('');
  const [pageLinkPosition, setPageLinkPosition] = useState({ x: 0, y: 0 });
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [currentAIAction, setCurrentAIAction] = useState<string | null>(null);
  const [aiResult, setAIResult] = useState<AIResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // AI機能の定義
  const aiFunctions: AIFunction[] = [
    {
      id: 'summarize',
      title: '要約する',
      icon: Sparkles,
      action: async (text: string) => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        return `【要約】${text.substring(0, 50)}...（AIにより簡潔にまとめられました）`;
      }
    },
    {
      id: 'expand',
      title: 'もっと詳しく',
      icon: FileEdit,
      action: async (text: string) => {
        await new Promise(resolve => setTimeout(resolve, 1800));
        return `${text}\n\nこの内容についてより詳しく説明すると、背景として以下の要因が考慮されます。まず第一に、現代のビジネス環境において重要な要素として挙げられるのは...（AIによる詳細化）`;
      }
    },
    {
      id: 'soften',
      title: '表現を柔らかく',
      icon: Brain,
      action: async (text: string) => {
        await new Promise(resolve => setTimeout(resolve, 1200));
        return `${text.replace(/である/g, 'です').replace(/だ。/g, 'でしょう。').replace(/〜べきだ/g, '〜していただければと思います')}（AIにより柔らかい表現に変更）`;
      }
    },
    {
      id: 'counter',
      title: '反論を探す',
      icon: Zap,
      action: async (text: string) => {
        await new Promise(resolve => setTimeout(resolve, 2000));
        return `${text}\n\n【反論の観点】\nしかし、この観点に対しては以下のような異なる見解も存在します：\n• 別のアプローチとして考えられるのは...\n• 一方で、反対意見として...\n• また、この考え方の限界として...（AIによる多角的検討）`;
      }
    },
    {
      id: 'research',
      title: '関連データを検索',
      icon: Search,
      action: async (text: string) => {
        await new Promise(resolve => setTimeout(resolve, 1600));
        return `${text}\n\n【関連データ・統計情報】\n• 最新の調査によると、関連する統計データでは...\n• 業界レポートによる数値：...\n• 過去5年間のトレンド分析：...\n• 比較データ：...（AIによる情報補完）`;
      }
    },
    {
      id: 'rephrase',
      title: '表現を変える',
      icon: MoreHorizontal,
      action: async (text: string) => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        return `${text}を別の表現で表すと、より理解しやすい形で説明することができます。つまり、同様の内容をより明確な言葉で表現するならば...（AIによる言い換え）`;
      }
    }
  ];

  // スラッシュコマンドの定義（拡張）
  const slashCommands: SlashCommand[] = [
    // 基本ブロック
    {
      id: 'text',
      title: 'テキスト',
      description: '通常のテキストブロック',
      icon: Type,
      keywords: ['text', 'テキスト', 'paragraph'],
      category: 'basic',
      blockType: 'paragraph',
      placeholder: 'テキストを入力...'
    },
    {
      id: 'heading1',
      title: '見出し1',
      description: 'セクションの大見出し',
      icon: Heading1,
      keywords: ['h1', 'heading', '見出し', 'title'],
      category: 'basic',
      blockType: 'heading1',
      placeholder: '見出し1'
    },
    {
      id: 'heading2',
      title: '見出し2',
      description: 'セクションの中見出し',
      icon: Heading2,
      keywords: ['h2', 'heading', '見出し'],
      category: 'basic',
      blockType: 'heading2',
      placeholder: '見出し2'
    },
    {
      id: 'heading3',
      title: '見出し3',
      description: 'セクションの小見出し',
      icon: Heading3,
      keywords: ['h3', 'heading', '見出し'],
      category: 'basic',
      blockType: 'heading3',
      placeholder: '見出し3'
    },
    {
      id: 'bulleted-list',
      title: '箇条書きリスト',
      description: '順序のないリスト',
      icon: List,
      keywords: ['ul', 'list', 'bullet', '箇条書き', 'リスト'],
      category: 'basic',
      blockType: 'list',
      placeholder: 'リスト項目'
    },
    {
      id: 'todo-list',
      title: 'ToDoリスト',
      description: 'チェックボックス付きリスト',
      icon: CheckSquare,
      keywords: ['todo', 'checkbox', 'task', 'タスク', 'チェック'],
      category: 'basic',
      blockType: 'list',
      placeholder: 'ToDoアイテム'
    },
    // メディアブロック
    {
      id: 'image',
      title: '画像',
      description: '画像をアップロード',
      icon: Image,
      keywords: ['image', '画像', 'photo', '写真'],
      category: 'media',
      blockType: 'image',
      placeholder: '画像を選択...'
    },
    {
      id: 'file',
      title: 'ファイル',
      description: 'ファイルをアップロード',
      icon: Paperclip,
      keywords: ['file', 'ファイル', 'attachment', '添付'],
      category: 'media',
      blockType: 'file',
      placeholder: 'ファイルを選択...'
    },
    // 高度なブロック
    {
      id: 'table',
      title: 'テーブル',
      description: '表を作成',
      icon: Table,
      keywords: ['table', 'テーブル', '表', 'grid'],
      category: 'advanced',
      blockType: 'table',
      placeholder: 'テーブル'
    },
    {
      id: 'math',
      title: '数式',
      description: 'LaTeX数式を記述',
      icon: Sigma,
      keywords: ['math', '数式', 'latex', 'formula'],
      category: 'advanced',
      blockType: 'math',
      placeholder: 'E = mc^2'
    },
    {
      id: 'divider',
      title: '区切り線',
      description: 'セクションの区切り',
      icon: Minus,
      keywords: ['divider', '区切り', 'separator', 'hr'],
      category: 'advanced',
      blockType: 'divider',
      placeholder: '---'
    },
    {
      id: 'toggle',
      title: 'トグルリスト',
      description: '展開可能なブロック',
      icon: ChevronRight,
      keywords: ['toggle', 'トグル', 'collapse', '折りたたみ'],
      category: 'advanced',
      blockType: 'toggle',
      placeholder: 'トグルタイトル'
    },
    {
      id: 'callout',
      title: 'コールアウト',
      description: '重要な情報を強調',
      icon: Lightbulb,
      keywords: ['callout', 'コールアウト', 'note', '注意'],
      category: 'advanced',
      blockType: 'callout',
      placeholder: '重要な情報'
    },
    // その他ブロック
    {
      id: 'code-block',
      title: 'コードブロック',
      description: 'コードの表示',
      icon: Code,
      keywords: ['code', 'コード', 'programming'],
      category: 'other',
      blockType: 'code',
      placeholder: 'console.log("Hello World");'
    },
    {
      id: 'quote',
      title: '引用',
      description: '引用ブロック',
      icon: Quote,
      keywords: ['quote', 'blockquote', '引用'],
      category: 'other',
      blockType: 'quote',
      placeholder: '引用テキスト'
    },
    {
      id: 'page-link',
      title: 'ページリンク',
      description: '他のメモへのリンク',
      icon: FileText,
      keywords: ['page', 'link', 'ページ', 'リンク', 'メモ'],
      category: 'other',
      blockType: 'paragraph',
      placeholder: 'ページリンク'
    }
  ];

  // Undo/Redo機能
  const saveToUndoStack = useCallback(() => {
    if (editorRef.current) {
      const currentContent = value;
      setUndoStack(prev => [...prev.slice(-19), currentContent]);
      setRedoStack([]);
    }
  }, [value]);

  const undo = useCallback(() => {
    if (undoStack.length > 0) {
      const prevContent = undoStack[undoStack.length - 1];
      const currentContent = value;
      
      setRedoStack(prev => [currentContent, ...prev]);
      setUndoStack(prev => prev.slice(0, -1));
      onChange(prevContent);
    }
  }, [undoStack, value, onChange]);

  const redo = useCallback(() => {
    if (redoStack.length > 0) {
      const nextContent = redoStack[0];
      const currentContent = value;
      
      setUndoStack(prev => [...prev, currentContent]);
      setRedoStack(prev => prev.slice(1));
      onChange(nextContent);
    }
  }, [redoStack, value, onChange]);

  // ブロックドラッグ&ドロップ
  const handleDragStart = useCallback((e: React.DragEvent, blockId: string) => {
    setDraggedBlockId(blockId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', blockId);
    
    // ドラッグ中のスタイル
    if (e.target instanceof HTMLElement) {
      e.target.style.opacity = '0.5';
    }
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    setDraggedBlockId(null);
    setDragOverBlockId(null);
    
    // スタイルをリセット
    if (e.target instanceof HTMLElement) {
      e.target.style.opacity = '1';
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, blockId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverBlockId(blockId);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOverBlockId(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/html');
    
    if (draggedId && draggedId !== targetBlockId) {
      saveToUndoStack();
      
      // DOM要素の並び替えを実行
      const editorElement = editorRef.current;
      if (editorElement) {
        const draggedElement = editorElement.querySelector(`[data-block-id="${draggedId}"]`) as HTMLElement;
        const targetElement = editorElement.querySelector(`[data-block-id="${targetBlockId}"]`) as HTMLElement;
        
        if (draggedElement && targetElement) {
          const parent = targetElement.parentElement;
          const targetIndex = Array.from(parent?.children || []).indexOf(targetElement);
          const draggedIndex = Array.from(parent?.children || []).indexOf(draggedElement);
          
          if (draggedIndex < targetIndex) {
            targetElement.insertAdjacentElement('afterend', draggedElement);
          } else {
            targetElement.insertAdjacentElement('beforebegin', draggedElement);
          }
          
          // HTMLの変更を反映
          const updatedContent = editorElement.innerHTML;
          onChange(updatedContent);
        }
      }
    }
    
    setDraggedBlockId(null);
    setDragOverBlockId(null);
  }, [saveToUndoStack, onChange]);

  // ブロック操作
  const handleBlockHover = useCallback((blockId: string, isEntering: boolean) => {
    setHoveredBlockId(isEntering ? blockId : null);
  }, []);

  const handleBlockMenuToggle = useCallback((blockId: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    setSelectedBlockId(blockId);
    setBlockMenuPosition({ x: rect.right + 10, y: rect.top });
    setShowBlockMenu(true);
  }, []);

  const duplicateBlock = useCallback((blockId: string) => {
    saveToUndoStack();
    const editorElement = editorRef.current;
    if (editorElement) {
      const blockElement = editorElement.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement;
      if (blockElement) {
        const clonedElement = blockElement.cloneNode(true) as HTMLElement;
        clonedElement.setAttribute('data-block-id', Date.now().toString());
        blockElement.insertAdjacentElement('afterend', clonedElement);
        onChange(editorElement.innerHTML);
      }
    }
    setShowBlockMenu(false);
  }, [saveToUndoStack, onChange]);

  const deleteBlock = useCallback((blockId: string) => {
    saveToUndoStack();
    const editorElement = editorRef.current;
    if (editorElement) {
      const blockElement = editorElement.querySelector(`[data-block-id="${blockId}"]`) as HTMLElement;
      if (blockElement && editorElement.children.length > 1) {
        blockElement.remove();
        onChange(editorElement.innerHTML);
      }
    }
    setShowBlockMenu(false);
  }, [saveToUndoStack, onChange]);

  const convertBlockType = useCallback((blockId: string, newType: BlockData['type']) => {
    saveToUndoStack();
    // TODO: ブロックタイプ変換の実装
    setShowBlockMenu(false);
  }, [saveToUndoStack]);

  // スラッシュコマンド操作
  const handleSlashCommand = useCallback((command: SlashCommand) => {
    saveToUndoStack();
    
    if (command.id === 'page-link') {
      setShowPageLinkSearch(true);
      setShowSlashMenu(false);
      return;
    }

    if (command.category === 'media') {
      if (command.id === 'image') {
        if (fileInputRef.current) {
          fileInputRef.current.accept = 'image/*';
          fileInputRef.current.click();
        }
      } else if (command.id === 'file') {
        if (fileInputRef.current) {
          fileInputRef.current.accept = '*';
          fileInputRef.current.click();
        }
      }
      setShowSlashMenu(false);
      return;
    }

    // 通常のブロック挿入処理
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const startContainer = range.startContainer;
      
      if (startContainer.nodeType === Node.TEXT_NODE) {
        const textContent = startContainer.textContent || '';
        const slashIndex = textContent.lastIndexOf('/');
        if (slashIndex !== -1) {
          // スラッシュ以降を削除
          const newRange = document.createRange();
          newRange.setStart(startContainer, slashIndex);
          newRange.setEnd(range.endContainer, range.endOffset);
          newRange.deleteContents();
          
          // 新しいブロック要素を作成
          let newElement: HTMLElement;
          const blockId = Date.now().toString();
          
          switch (command.blockType) {
            case 'heading1':
              newElement = document.createElement('h1');
              newElement.className = 'text-3xl font-bold my-4';
              break;
            case 'heading2':
              newElement = document.createElement('h2');
              newElement.className = 'text-2xl font-semibold my-3';
              break;
            case 'heading3':
              newElement = document.createElement('h3');
              newElement.className = 'text-xl font-medium my-2';
              break;
            case 'list':
              newElement = document.createElement('ul');
              newElement.className = 'list-disc pl-6 my-2';
              const li = document.createElement('li');
              li.textContent = command.placeholder;
              newElement.appendChild(li);
              break;
            case 'quote':
              newElement = document.createElement('blockquote');
              newElement.className = 'border-l-4 border-primary/30 pl-4 py-2 my-4 bg-muted/20 italic';
              break;
            case 'code':
              newElement = document.createElement('pre');
              newElement.className = 'bg-muted/50 p-4 rounded-lg my-4 overflow-x-auto';
              const code = document.createElement('code');
              code.textContent = command.placeholder;
              newElement.appendChild(code);
              break;
            case 'table':
              newElement = document.createElement('div');
              newElement.className = 'my-4 overflow-x-auto';
              newElement.innerHTML = `
                <table class="w-full border-collapse border border-border rounded-lg">
                  <thead class="bg-muted/30">
                    <tr>
                      <th class="border border-border p-3 text-left font-medium">ヘッダー1</th>
                      <th class="border border-border p-3 text-left font-medium">ヘッダー2</th>
                      <th class="border border-border p-3 text-left font-medium">ヘッダー3</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="border border-border p-3">セル1</td>
                      <td class="border border-border p-3">セル2</td>
                      <td class="border border-border p-3">セル3</td>
                    </tr>
                  </tbody>
                </table>
              `;
              break;
            case 'math':
              newElement = document.createElement('div');
              newElement.className = 'math-block my-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-center';
              newElement.innerHTML = `<span class="text-lg font-mono">${command.placeholder}</span>`;
              break;
            case 'divider':
              newElement = document.createElement('hr');
              newElement.className = 'my-6 border-t-2 border-muted';
              break;
            case 'toggle':
              newElement = document.createElement('details');
              newElement.className = 'my-2 border border-border rounded-lg';
              newElement.innerHTML = `
                <summary class="p-3 cursor-pointer hover:bg-muted/30 font-medium flex items-center gap-2">
                  ${command.placeholder}
                </summary>
                <div class="p-3 pt-0">
                  <p class="text-muted-foreground">ここに詳細内容を入力...</p>
                </div>
              `;
              break;
            case 'callout':
              newElement = document.createElement('div');
              newElement.className = 'callout my-4 p-4 border-l-4 border-yellow-400 bg-yellow-50 rounded-r-lg';
              newElement.innerHTML = `
                <div class="flex items-start gap-3">
                  <div class="flex-shrink-0 w-5 h-5 text-yellow-600 mt-0.5">💡</div>
                  <div class="flex-1">
                    <div class="font-medium text-yellow-800 mb-1">ポイント</div>
                    <div class="text-yellow-700">${command.placeholder}</div>
                  </div>
                </div>
              `;
              break;
            default:
              newElement = document.createElement('p');
              newElement.className = 'my-2';
              break;
          }
          
          // ブロックIDとドラッグ可能属性を設定
          newElement.setAttribute('data-block-id', blockId);
          newElement.setAttribute('draggable', 'true');
          
          if (command.blockType !== 'list' && command.blockType !== 'code' && command.blockType !== 'table' && 
              command.blockType !== 'divider' && command.blockType !== 'toggle' && command.blockType !== 'callout' && 
              command.blockType !== 'math') {
            newElement.textContent = command.placeholder;
          }
          
          // プレースホルダースタイルを追加
          if (newElement.textContent && command.blockType !== 'divider') {
            newElement.style.color = 'var(--color-muted-foreground)';
            newElement.setAttribute('data-placeholder', 'true');
          }
          
          newRange.insertNode(newElement);
          
          // カーソルを新しい要素の中に移動
          const newSelection = window.getSelection();
          if (newSelection) {
            newSelection.removeAllRanges();
            const newRange2 = document.createRange();
            if (command.blockType === 'list') {
              newRange2.selectNodeContents(newElement.querySelector('li')!);
            } else if (command.blockType === 'code') {
              newRange2.selectNodeContents(newElement.querySelector('code')!);
            } else if (command.blockType !== 'divider' && command.blockType !== 'table' && 
                      command.blockType !== 'toggle' && command.blockType !== 'callout' &&
                      command.blockType !== 'math') {
              newRange2.selectNodeContents(newElement);
            }
            if (newRange2.startContainer) {
              newSelection.addRange(newRange2);
            }
          }
        }
      }
    }
    
    setShowSlashMenu(false);
    setSlashFilter('');
    setCurrentSlashBlockId(null);
  }, [saveToUndoStack]);

  // AI処理
  const handleAIAction = useCallback(async (actionId: string) => {
    if (!selectedText.trim()) return;

    const aiFunction = aiFunctions.find(f => f.id === actionId);
    if (!aiFunction) return;

    setIsProcessingAI(true);
    setCurrentAIAction(actionId);
    setShowAIMenu(false);

    try {
      const result = await aiFunction.action(selectedText);
      
      // 選択範囲の位置を取得
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        setAIResult({
          original: selectedText,
          result: result,
          position: { x: rect.left, y: rect.bottom + 10 },
          selection: { start: range.startOffset, end: range.endOffset }
        });
      }
      
    } catch (error) {
      console.error('AI処理エラー:', error);
    } finally {
      setIsProcessingAI(false);
      setCurrentAIAction(null);
      setShowUnifiedToolbar(false);
    }
  }, [selectedText, aiFunctions]);

  // AI結果の適用
  const handleAIResultAction = useCallback((action: 'replace' | 'insert' | 'discard') => {
    if (!aiResult) return;

    saveToUndoStack();

    if (action === 'replace') {
      // 選択範囲を置換
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(document.createTextNode(aiResult.result));
      }
    } else if (action === 'insert') {
      // 下に新しいブロックとして挿入
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const container = range.commonAncestorContainer;
        let blockElement = container.nodeType === Node.TEXT_NODE ? container.parentElement : container as HTMLElement;
        
        // 最も近いブロック要素を見つける
        while (blockElement && !['P', 'H1', 'H2', 'H3', 'LI', 'BLOCKQUOTE', 'PRE', 'DIV'].includes(blockElement.tagName)) {
          blockElement = blockElement.parentElement;
        }
        
        if (blockElement) {
          const newParagraph = document.createElement('p');
          newParagraph.className = 'my-2';
          newParagraph.textContent = aiResult.result;
          newParagraph.setAttribute('data-block-id', Date.now().toString());
          newParagraph.setAttribute('draggable', 'true');
          blockElement.insertAdjacentElement('afterend', newParagraph);
        }
      }
    }
    
    setAIResult(null);
    onChange(editorRef.current?.innerHTML || '');
  }, [aiResult, saveToUndoStack, onChange]);

  // ファイルアップロード処理
  const handleFileUpload = useCallback((files: FileList | null) => {
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const imageUrl = e.target?.result as string;
          const selection = window.getSelection();
          if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const imageDiv = document.createElement('div');
            imageDiv.className = 'my-4';
            imageDiv.setAttribute('data-block-id', Date.now().toString());
            imageDiv.setAttribute('draggable', 'true');
            imageDiv.innerHTML = `
              <img src="${imageUrl}" alt="${file.name}" class="max-w-full h-auto rounded-lg border" />
              <p class="text-sm text-muted-foreground mt-2 text-center">${file.name}</p>
            `;
            range.insertNode(imageDiv);
          }
        };
        reader.readAsDataURL(file);
      } else {
        const fileUrl = URL.createObjectURL(file);
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const fileDiv = document.createElement('div');
          fileDiv.className = 'file-attachment inline-flex items-center gap-3 px-4 py-3 bg-muted/30 hover:bg-muted/50 rounded-lg cursor-pointer transition-colors my-2 border border-dashed';
          fileDiv.setAttribute('data-file-url', fileUrl);
          fileDiv.setAttribute('data-block-id', Date.now().toString());
          fileDiv.setAttribute('draggable', 'true');
          fileDiv.innerHTML = `
            <svg class="h-5 w-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path>
            </svg>
            <div>
              <div class="text-sm font-medium">${file.name}</div>
              <div class="text-xs text-muted-foreground">クリックしてダウンロード</div>
            </div>
          `;
          range.insertNode(fileDiv);
        }
      }
    });

    if (onAddFiles) {
      onAddFiles(Array.from(files));
    }
  }, [onAddFiles]);

  // ドラッグ&ドロップ関連（ファイル）
  const handleFileDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      setIsDragging(true);
    }
  }, []);

  const handleFileDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  }, [handleFileUpload]);

  // エディタの内容変更時
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    
    // プレースホルダーの処理
    if (target.getAttribute('data-placeholder') === 'true' && target.textContent) {
      target.style.color = '';
      target.removeAttribute('data-placeholder');
    }
    
    // カーソル位置の取得
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    
    const range = selection.getRangeAt(0);
    const textNode = range.startContainer;
    
    // テキストノード内でスラッシュをチェック
    if (textNode.nodeType === Node.TEXT_NODE) {
      const textContent = textNode.textContent || '';
      const cursorOffset = range.startOffset;
      
      // カーソル前の文字がスラッシュかチェック
      if (cursorOffset > 0 && textContent[cursorOffset - 1] === '/') {
        // 行の始めまたは空白の後のスラッシュかチェック
        const beforeSlash = textContent.substring(0, cursorOffset - 1);
        const isStartOfLine = beforeSlash === '' || beforeSlash.endsWith('\n') || /\s$/.test(beforeSlash);
        
        if (isStartOfLine) {
          const rect = range.getBoundingClientRect();
          const viewportHeight = window.innerHeight;
          const menuHeight = 400; // メニューの概算高さ
          
          // 画面下部に近い場合は上向きに表示
          const shouldShowAbove = rect.bottom + menuHeight > viewportHeight - 50;
          
          setSlashMenuPosition({ 
            x: rect.left, 
            y: shouldShowAbove ? rect.top - menuHeight : rect.bottom + 5 
          });
          setShowSlashMenu(true);
          setSlashFilter('');
        }
      } else if (showSlashMenu) {
        // スラッシュ以降の文字でフィルタリング
        const slashIndex = textContent.lastIndexOf('/', cursorOffset);
        if (slashIndex !== -1) {
          const filter = textContent.substring(slashIndex + 1, cursorOffset);
          setSlashFilter(filter);
        } else {
          setShowSlashMenu(false);
        }
      }
    }

    // HTMLの変更を反映
    const currentContent = target.innerHTML;
    onChange(currentContent);
  }, [showSlashMenu, onChange]);

  // テキスト選択時の処理
  const handleSelection = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      const selectedText = selection.toString().trim();
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      setSelectedText(selectedText);
      setUnifiedToolbarPosition({
        x: rect.left + rect.width / 2,
        y: rect.top - 55
      });
      setShowUnifiedToolbar(true);
    } else {
      setShowUnifiedToolbar(false);
      setShowAIMenu(false);
      setSelectedText('');
    }
  }, []);

  // キーボードイベント処理
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Undo/Redo
    if ((e.ctrlKey || e.metaKey)) {
      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    }
    
    // Escapeでメニューを閉じる
    if (e.key === 'Escape') {
      setShowSlashMenu(false);
      setShowUnifiedToolbar(false);
      setShowAIMenu(false);
      setShowPageLinkSearch(false);
      setShowBlockMenu(false);
      setAIResult(null);
    }
  }, [undo, redo]);

  // フィルタされたスラッシュコマンド
  const filteredCommands = slashCommands.filter(cmd =>
    slashFilter === '' || 
    cmd.keywords.some(keyword => 
      keyword.toLowerCase().includes(slashFilter.toLowerCase())
    ) ||
    cmd.title.toLowerCase().includes(slashFilter.toLowerCase())
  );

  const commandsByCategory = {
    basic: filteredCommands.filter(cmd => cmd.category === 'basic'),
    media: filteredCommands.filter(cmd => cmd.category === 'media'),
    advanced: filteredCommands.filter(cmd => cmd.category === 'advanced'),
    other: filteredCommands.filter(cmd => cmd.category === 'other')
  };

  // ページリンク作成
  const createPageLink = useCallback((memoId: string, title: string) => {
    const linkHtml = `<div class="page-link inline-flex items-center gap-2 px-3 py-2 bg-muted/50 hover:bg-muted rounded-lg cursor-pointer transition-colors my-2 border" data-memo-id="${memoId}" data-block-id="${Date.now()}" draggable="true">
      <svg class="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
      </svg>
      <span class="text-sm font-medium">${title}</span>
    </div>&nbsp;`;
    
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const div = document.createElement('div');
      div.innerHTML = linkHtml;
      range.insertNode(div.firstChild!);
    }
    
    setShowPageLinkSearch(false);
    setPageLinkSearchTerm('');
  }, []);

  // 新規メモ作成
  const handleCreateNewMemo = useCallback(() => {
    if (onCreateMemo && pageLinkSearchTerm.trim()) {
      const newMemoId = onCreateMemo(pageLinkSearchTerm.trim());
      createPageLink(newMemoId, pageLinkSearchTerm.trim());
    }
  }, [onCreateMemo, pageLinkSearchTerm, createPageLink]);

  // フィルタされたメモ
  const filteredMemos = allMemos.filter(memo =>
    memo.title.toLowerCase().includes(pageLinkSearchTerm.toLowerCase())
  );

  // 初期化時にHTMLを設定
  useEffect(() => {
    if (editorRef.current && value) {
      editorRef.current.innerHTML = value;
      
      // 既存の要素にドラッグ&ドロップイベントを追加
      const elements = editorRef.current.querySelectorAll('[data-block-id]');
      elements.forEach((element) => {
        const htmlElement = element as HTMLElement;
        htmlElement.setAttribute('draggable', 'true');
        
        htmlElement.addEventListener('dragstart', (e) => handleDragStart(e as any, htmlElement.getAttribute('data-block-id')!));
        htmlElement.addEventListener('dragend', handleDragEnd as any);
        htmlElement.addEventListener('dragover', (e) => handleDragOver(e as any, htmlElement.getAttribute('data-block-id')!));
        htmlElement.addEventListener('dragleave', handleDragLeave as any);
        htmlElement.addEventListener('drop', (e) => handleDrop(e as any, htmlElement.getAttribute('data-block-id')!));
      });
    }
  }, []);

  // ページリンククリック処理
  const handlePageLinkClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const pageLink = target.closest('.page-link') as HTMLElement;
    
    if (pageLink) {
      e.preventDefault();
      const memoId = pageLink.getAttribute('data-memo-id');
      if (memoId && onOpenMemo) {
        onOpenMemo(memoId);
      }
    }
  }, [onOpenMemo]);

  // ファイル添付クリック処理
  const handleFileClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const fileAttachment = target.closest('.file-attachment') as HTMLElement;
    
    if (fileAttachment) {
      e.preventDefault();
      const fileUrl = fileAttachment.getAttribute('data-file-url');
      if (fileUrl) {
        const a = document.createElement('a');
        a.href = fileUrl;
        a.download = '';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    }
  }, []);

  return (
    <div className="relative w-full">
      {/* 隠しファイル入力 */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        onChange={(e) => handleFileUpload(e.target.files)}
      />

      {/* ドラッグ&ドロップオーバーレイ */}
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center">
          <div className="text-center">
            <Upload className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="text-primary font-medium">ファイルをドロップしてください</p>
            <p className="text-sm text-muted-foreground">画像やファイルが本文に埋め込まれます</p>
          </div>
        </div>
      )}

      {/* メインエディタ（没入型デザイン + 下部余裕） */}
      <div className="relative">
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onMouseUp={handleSelection}
          onKeyUp={handleSelection}
          onKeyDown={handleKeyDown}
          onClick={(e) => {
            handlePageLinkClick(e);
            handleFileClick(e);
          }}
          onDragOver={handleFileDragOver}
          onDragLeave={handleFileDragLeave}
          onDrop={handleFileDrop}
          className="min-h-[500px] w-full p-8 pb-32 focus:outline-none prose prose-lg max-w-none bg-transparent [&>*]:relative [&>*]:group"
          style={{
            fontSize: '1.125rem',
            lineHeight: '1.75',
            fontFamily: 'inherit'
          }}
          suppressContentEditableWarning
          autoFocus={autoFocus}
          data-placeholder={placeholder || "メモの内容を入力してください...\n\n/ でコマンドメニューを表示\nファイルをドラッグ&ドロップで埋め込み"}
        />

        {/* ブロックハンドル - 修正されたCSS */}
        <style dangerouslySetInnerHTML={{
          __html: `
            [contenteditable] > *:hover::before {
              content: '';
              position: absolute;
              left: -40px;
              top: 50%;
              transform: translateY(-50%);
              width: 24px;
              height: 16px;
              background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='9' cy='5' r='1'/%3E%3Ccircle cx='15' cy='5' r='1'/%3E%3Ccircle cx='9' cy='12' r='1'/%3E%3Ccircle cx='15' cy='12' r='1'/%3E%3Ccircle cx='9' cy='19' r='1'/%3E%3Ccircle cx='15' cy='19' r='1'/%3E%3C/svg%3E");
              background-repeat: no-repeat;
              background-position: center;
              cursor: grab;
              opacity: 0;
              transition: opacity 0.2s;
              pointer-events: auto;
            }
            
            [contenteditable] > *:hover::before {
              opacity: 1;
            }
            
            [contenteditable] > *:hover::after {
              content: '⋮';
              position: absolute;
              left: -20px;
              top: 50%;
              transform: translateY(-50%);
              width: 16px;
              height: 16px;
              background: var(--color-muted);
              border-radius: 4px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 12px;
              color: var(--color-muted-foreground);
              cursor: pointer;
              opacity: 0;
              transition: opacity 0.2s;
            }
            
            [contenteditable] > *:hover::after {
              opacity: 1;
            }
            
            [contenteditable] > *[data-block-id]:hover {
              outline: 2px dashed var(--color-primary);
              outline-offset: 2px;
            }
            
            [contenteditable] > *[data-block-id].drag-over {
              outline: 2px solid var(--color-primary);
              outline-offset: 2px;
              background-color: var(--color-primary/5);
            }
          `
        }} />
      </div>

      {/* スラッシュコマンドメニュー */}
      <AnimatePresence>
        {showSlashMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="fixed z-50 w-96 max-h-80 overflow-y-auto shadow-lg"
            style={{
              left: Math.max(10, Math.min(slashMenuPosition.x, window.innerWidth - 400)),
              top: Math.max(10, slashMenuPosition.y)
            }}
          >
            <Card className="border">
              <div className="p-3">
                <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
                  <Zap className="h-3 w-3" />
                  ブロックを挿入 {slashFilter && `"${slashFilter}" で検索中`}
                </div>
                
                <div className="space-y-4">
                  {/* 基本ブロック */}
                  {commandsByCategory.basic.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-2 px-1">基本</div>
                      <div className="space-y-1">
                        {commandsByCategory.basic.map((command) => (
                          <Button
                            key={command.id}
                            variant="ghost"
                            className="w-full justify-start h-auto p-3 text-left hover:bg-muted/50"
                            onClick={() => handleSlashCommand(command)}
                          >
                            <command.icon className="h-4 w-4 mr-3 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1">
                              <div className="text-sm font-medium">{command.title}</div>
                              <div className="text-xs text-muted-foreground">{command.description}</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* メディアブロック */}
                  {commandsByCategory.media.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-2 px-1">メディア</div>
                      <div className="space-y-1">
                        {commandsByCategory.media.map((command) => (
                          <Button
                            key={command.id}
                            variant="ghost"
                            className="w-full justify-start h-auto p-3 text-left hover:bg-muted/50"
                            onClick={() => handleSlashCommand(command)}
                          >
                            <command.icon className="h-4 w-4 mr-3 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1">
                              <div className="text-sm font-medium">{command.title}</div>
                              <div className="text-xs text-muted-foreground">{command.description}</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 高度なブロック */}
                  {commandsByCategory.advanced.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-2 px-1">高度</div>
                      <div className="space-y-1">
                        {commandsByCategory.advanced.map((command) => (
                          <Button
                            key={command.id}
                            variant="ghost"
                            className="w-full justify-start h-auto p-3 text-left hover:bg-muted/50"
                            onClick={() => handleSlashCommand(command)}
                          >
                            <command.icon className="h-4 w-4 mr-3 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1">
                              <div className="text-sm font-medium">{command.title}</div>
                              <div className="text-xs text-muted-foreground">{command.description}</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* その他ブロック */}
                  {commandsByCategory.other.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-2 px-1">その他</div>
                      <div className="space-y-1">
                        {commandsByCategory.other.map((command) => (
                          <Button
                            key={command.id}
                            variant="ghost"
                            className="w-full justify-start h-auto p-3 text-left hover:bg-muted/50"
                            onClick={() => handleSlashCommand(command)}
                          >
                            <command.icon className="h-4 w-4 mr-3 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1">
                              <div className="text-sm font-medium">{command.title}</div>
                              <div className="text-xs text-muted-foreground">{command.description}</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                {filteredCommands.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Search className="h-6 w-6 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">該当するコマンドが見つかりません</p>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ブロックコンテキストメニュー */}
      <AnimatePresence>
        {showBlockMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-50 w-56"
            style={{
              left: Math.max(10, Math.min(blockMenuPosition.x, window.innerWidth - 240)),
              top: Math.max(10, blockMenuPosition.y)
            }}
          >
            <Card className="border shadow-lg">
              <div className="p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-sm"
                  onClick={() => deleteBlock(selectedBlockId!)}
                >
                  <Trash2 className="h-3 w-3 mr-2" />
                  削除
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-sm"
                  onClick={() => duplicateBlock(selectedBlockId!)}
                >
                  <Copy className="h-3 w-3 mr-2" />
                  複製
                </Button>
                <div className="relative group">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between text-sm"
                  >
                    <div className="flex items-center">
                      <RefreshCw className="h-3 w-3 mr-2" />
                      ブロックタイプ変換
                    </div>
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-sm"
                >
                  <Copy className="h-3 w-3 mr-2" />
                  コピー
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 統合フローティングツールバー */}
      <AnimatePresence>
        {showUnifiedToolbar && !isProcessingAI && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-50"
            style={{
              left: Math.max(10, Math.min(unifiedToolbarPosition.x - 200, window.innerWidth - 400)),
              top: Math.max(10, unifiedToolbarPosition.y)
            }}
          >
            <Card className="bg-white border shadow-lg">
              <div className="flex items-center p-2">
                {/* AI機能 */}
                <div className="flex items-center pr-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-3 hover:bg-primary/10"
                    onClick={() => setShowAIMenu(!showAIMenu)}
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    <span className="text-sm">AIに依頼</span>
                  </Button>
                </div>

                <Separator orientation="vertical" className="h-6" />

                {/* 書式設定 */}
                <div className="flex items-center pl-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 hover:bg-muted"
                    onClick={() => document.execCommand('bold', false)}
                    title="太字"
                  >
                    <Bold className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 hover:bg-muted"
                    onClick={() => document.execCommand('italic', false)}
                    title="斜体"
                  >
                    <Italic className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 hover:bg-muted"
                    onClick={() => document.execCommand('underline', false)}
                    title="下線"
                  >
                    <Underline className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 hover:bg-muted"
                    onClick={() => document.execCommand('strikeThrough', false)}
                    title="取り消し線"
                  >
                    <Strikethrough className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 hover:bg-muted"
                    onClick={() => document.execCommand('code', false)}
                    title="インラインコード"
                  >
                    <Code2 className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 hover:bg-muted"
                    onClick={() => {
                      const url = prompt('リンクURLを入力してください:');
                      if (url) document.execCommand('createLink', false, url);
                    }}
                    title="リンク"
                  >
                    <Link2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* AI機能サブメニュー */}
              <AnimatePresence>
                {showAIMenu && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t"
                  >
                    <div className="p-2 grid grid-cols-2 gap-1">
                      {aiFunctions.map((aiFunc) => (
                        <Button
                          key={aiFunc.id}
                          size="sm"
                          variant="ghost"
                          className="h-8 justify-start text-xs hover:bg-primary/10"
                          onClick={() => handleAIAction(aiFunc.id)}
                        >
                          <aiFunc.icon className="h-3 w-3 mr-1" />
                          {aiFunc.title}
                        </Button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              
              {/* 選択テキスト情報 */}
              <div className="px-3 pb-2">
                <div className="text-xs text-muted-foreground">
                  {selectedText.length}文字選択中
                  {selectedText.length > 5 && ' • AI機能が利用可能'}
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI処理中の表示 */}
      <AnimatePresence>
        {isProcessingAI && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-50"
            style={{
              left: Math.max(10, Math.min(unifiedToolbarPosition.x - 100, window.innerWidth - 200)),
              top: Math.max(10, unifiedToolbarPosition.y)
            }}
          >
            <Card className="bg-primary/5 border-primary/20 shadow-lg">
              <div className="flex items-center p-4 gap-3">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <div>
                  <div className="text-sm font-medium">AI処理中...</div>
                  <div className="text-xs text-muted-foreground">
                    {aiFunctions.find(f => f.id === currentAIAction)?.title}を実行しています
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI結果プレビューポップアップ */}
      <AnimatePresence>
        {aiResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="fixed z-50 w-96"
            style={{
              left: Math.max(10, Math.min(aiResult.position.x, window.innerWidth - 400)),
              top: Math.max(10, aiResult.position.y)
            }}
          >
            <Card className="border shadow-lg">
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">AI処理結果</span>
                </div>
                
                {/* 元のテキスト */}
                <div>
                  <div className="text-xs text-muted-foreground mb-1">元のテキスト:</div>
                  <div className="text-sm p-2 bg-muted/30 rounded border-l-2 border-muted">
                    {aiResult.original}
                  </div>
                </div>
                
                {/* AI生成結果 */}
                <div>
                  <div className="text-xs text-muted-foreground mb-1">AI生成結果:</div>
                  <div className="text-sm p-3 bg-primary/5 rounded border-l-2 border-primary">
                    {aiResult.result}
                  </div>
                </div>
                
                {/* アクションボタン */}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleAIResultAction('replace')}
                    className="flex items-center gap-2"
                  >
                    <Replace className="h-3 w-3" />
                    置換
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAIResultAction('insert')}
                    className="flex items-center gap-2"
                  >
                    <Insert className="h-3 w-3" />
                    下に挿入
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleAIResultAction('discard')}
                    className="flex items-center gap-2"
                  >
                    <X className="h-3 w-3" />
                    破棄
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ページリンク検索 */}
      <AnimatePresence>
        {showPageLinkSearch && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="fixed z-50 w-80"
            style={{
              left: Math.max(10, Math.min(slashMenuPosition.x, window.innerWidth - 320)),
              top: Math.max(10, slashMenuPosition.y)
            }}
          >
            <Card className="border shadow-lg">
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">ページリンクを挿入</span>
                </div>
                
                <Input
                  value={pageLinkSearchTerm}
                  onChange={(e) => setPageLinkSearchTerm(e.target.value)}
                  placeholder="メモを検索または新規作成..."
                  className="text-sm"
                  autoFocus
                />

                <div className="max-h-64 overflow-y-auto space-y-1">
                  {/* 新規作成オプション */}
                  {pageLinkSearchTerm.trim() && !filteredMemos.some(m => m.title === pageLinkSearchTerm) && (
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-auto p-3 text-left"
                      onClick={handleCreateNewMemo}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg border-2 border-dashed border-muted-foreground flex items-center justify-center">
                          <Plus className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-medium">「{pageLinkSearchTerm}」を作成</div>
                          <div className="text-xs text-muted-foreground">新しいメモを作成してリンク</div>
                        </div>
                      </div>
                    </Button>
                  )}

                  {/* 既存メモ */}
                  {filteredMemos.slice(0, 5).map((memo) => (
                    <Button
                      key={memo.id}
                      variant="ghost"
                      className="w-full justify-start h-auto p-3 text-left"
                      onClick={() => createPageLink(memo.id, memo.title)}
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{memo.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {memo.tags.slice(0, 2).join(', ')}
                            {memo.tags.length > 2 && ` +${memo.tags.length - 2}`}
                          </div>
                        </div>
                      </div>
                    </Button>
                  ))}

                  {filteredMemos.length === 0 && !pageLinkSearchTerm.trim() && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Search className="h-6 w-6 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">メモを検索するか、新しいタイトルを入力してください</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowPageLinkSearch(false);
                      setPageLinkSearchTerm('');
                    }}
                    className="flex-1"
                  >
                    キャンセル
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 背景クリックでメニューを閉じる */}
      {(showSlashMenu || showUnifiedToolbar || showPageLinkSearch || showBlockMenu || aiResult) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setShowSlashMenu(false);
            setShowUnifiedToolbar(false);
            setShowAIMenu(false);
            setShowPageLinkSearch(false);
            setShowBlockMenu(false);
            setAIResult(null);
          }}
        />
      )}
    </div>
  );
}