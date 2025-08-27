import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { motion, AnimatePresence } from 'motion/react';
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  CheckSquare,
  Code,
  Quote,
  Image,
  Paperclip,
  Table,
  Sigma,
  Minus,
  ChevronRight,
  ChevronDown,
  Lightbulb,
  Plus,
  GripVertical,
  MoreVertical,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  X,
  Upload,
  FileText,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code2,
  Link2,
  Sparkles,
  Zap,
  MoreHorizontal,
  Brain,
  FileEdit,
  Search,
  Replace,
  ArrowDown as Insert,
  TableCellsMerge,
  Calculator
} from 'lucide-react';

interface Block {
  id: string;
  type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'list' | 'todo' | 'quote' | 'code' | 'table' | 'math' | 'divider' | 'toggle' | 'callout' | 'image' | 'file';
  content: any;
  metadata?: any;
}

interface UnifiedWYSIWYGEditorProps {
  initialBlocks?: Block[];
  onChange: (blocks: Block[]) => void;
  onAddFiles?: (files: File[]) => void;
  placeholder?: string;
  allMemos?: any[];
  onOpenMemo?: (memoId: string) => void;
  onCreateMemo?: (title: string) => string;
}

interface SlashCommand {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string[];
  category: 'basic' | 'media' | 'advanced' | 'other';
  blockType: Block['type'];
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
  blockId: string;
}

// インタラクション状態の定義
type InteractionState = 
  | 'default' // デフォルト状態：自由にテキスト入力・編集
  | 'blockHover' // ブロックホバー状態
  | 'textSelection' // テキスト選択状態
  | 'slashCommand' // スラッシュコマンド状態
  | 'blockMenu' // ブロックメニュー状態
  | 'dragDrop'; // ドラッグ&ドロップ状態

const BLOCK_TYPES: SlashCommand[] = [
  // 基本ブロック
  { id: 'paragraph', title: 'テキスト', description: '通常のテキストを入力', icon: Type, keywords: ['text', 'テキスト', 'paragraph'], category: 'basic', blockType: 'paragraph' },
  { id: 'heading1', title: '見出し1', description: 'セクションの大見出し', icon: Heading1, keywords: ['h1', 'heading', '見出し', 'title'], category: 'basic', blockType: 'heading1' },
  { id: 'heading2', title: '見出し2', description: 'セクションの中見出し', icon: Heading2, keywords: ['h2', 'heading', '見出し'], category: 'basic', blockType: 'heading2' },
  { id: 'heading3', title: '見出し3', description: 'セクションの小見出し', icon: Heading3, keywords: ['h3', 'heading', '見出し'], category: 'basic', blockType: 'heading3' },
  { id: 'list', title: '箇条書きリスト', description: '順序のないリスト', icon: List, keywords: ['ul', 'list', 'bullet', '箇条書き', 'リスト'], category: 'basic', blockType: 'list' },
  { id: 'todo', title: 'ToDoリスト', description: 'チェックボックス付きリスト', icon: CheckSquare, keywords: ['todo', 'checkbox', 'task', 'タスク', 'チェック'], category: 'basic', blockType: 'todo' },
  
  // メディアブロック
  { id: 'image', title: '画像', description: '画像をアップロード', icon: Image, keywords: ['image', '画像', 'photo', '写真'], category: 'media', blockType: 'image' },
  { id: 'file', title: 'ファイル', description: 'ファイルをアップロード', icon: Paperclip, keywords: ['file', 'ファイル', 'attachment', '添付'], category: 'media', blockType: 'file' },
  
  // 高度なブロック
  { id: 'table', title: 'テーブル', description: '表を作成', icon: Table, keywords: ['table', 'テーブル', '表', 'grid'], category: 'advanced', blockType: 'table' },
  { id: 'math', title: '数式', description: 'LaTeX数式を記述', icon: Sigma, keywords: ['math', '数式', 'latex', 'formula'], category: 'advanced', blockType: 'math' },
  { id: 'divider', title: '区切り線', description: 'セクションの区切り', icon: Minus, keywords: ['divider', '区切り', 'separator', 'hr'], category: 'advanced', blockType: 'divider' },
  { id: 'toggle', title: 'トグルリスト', description: '展開可能なブロック', icon: ChevronRight, keywords: ['toggle', 'トグル', 'collapse', '折りたたみ'], category: 'advanced', blockType: 'toggle' },
  { id: 'callout', title: 'コールアウト', description: '重要な情報を強調', icon: Lightbulb, keywords: ['callout', 'コールアウト', 'note', '注意'], category: 'advanced', blockType: 'callout' },
  
  // その他ブロック
  { id: 'code', title: 'コードブロック', description: 'コードの表示', icon: Code, keywords: ['code', 'コード', 'programming'], category: 'other', blockType: 'code' },
  { id: 'quote', title: '引用', description: '引用ブロック', icon: Quote, keywords: ['quote', 'blockquote', '引用'], category: 'other', blockType: 'quote' }
];

const AI_FUNCTIONS: AIFunction[] = [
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

export function UnifiedWYSIWYGEditor({
  initialBlocks = [],
  onChange,
  onAddFiles,
  placeholder,
  allMemos = [],
  onOpenMemo,
  onCreateMemo
}: UnifiedWYSIWYGEditorProps) {
  const [blocks, setBlocks] = useState<Block[]>(() => {
    if (initialBlocks.length > 0) {
      return initialBlocks;
    }
    return [{ id: '1', type: 'paragraph', content: '' }];
  });
  
  // インタラクション状態管理
  const [interactionState, setInteractionState] = useState<InteractionState>('default');
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null);
  
  // メニュー状態
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ x: 0, y: 0 });
  const [slashFilter, setSlashFilter] = useState('');
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null);
  
  const [showBlockMenu, setShowBlockMenu] = useState(false);
  const [showBlockTypeMenu, setShowBlockTypeMenu] = useState(false);
  const [blockMenuPosition, setBlockMenuPosition] = useState({ x: 0, y: 0 });
  
  const [showFloatingToolbar, setShowFloatingToolbar] = useState(false);
  const [showAIMenu, setShowAIMenu] = useState(false);
  const [floatingToolbarPosition, setFloatingToolbarPosition] = useState({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState('');
  const [selectedTextBlockId, setSelectedTextBlockId] = useState<string | null>(null);
  
  // AI処理状態
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [currentAIAction, setCurrentAIAction] = useState<string | null>(null);
  const [aiResult, setAIResult] = useState<AIResult | null>(null);
  
  // ファイル関連
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // blocksが変更されたらonChangeを呼ぶ（render中のsetStateを避けるためuseEffect使用）
  useEffect(() => {
    onChange(blocks);
  }, [blocks, onChange]);

  // インタラクション状態の変更
  const changeInteractionState = useCallback((newState: InteractionState) => {
    // 状態変更時に他のメニューを閉じる
    if (newState !== 'slashCommand') {
      setShowSlashMenu(false);
    }
    if (newState !== 'blockMenu') {
      setShowBlockMenu(false);
      setShowBlockTypeMenu(false);
    }
    if (newState !== 'textSelection') {
      setShowFloatingToolbar(false);
      setShowAIMenu(false);
    }
    
    setInteractionState(newState);
  }, []);

  // ブロックの更新
  const updateBlock = useCallback((blockId: string, updates: Partial<Block>) => {
    setBlocks(prev => {
      const newBlocks = prev.map(block => 
        block.id === blockId ? { ...block, ...updates } : block
      );
      return newBlocks;
    });
  }, []);

  // ブロックの追加
  const addBlock = useCallback((afterBlockId: string, type: Block['type'] = 'paragraph') => {
    const newBlock: Block = {
      id: Date.now().toString(),
      type,
      content: getDefaultBlockContent(type)
    };

    setBlocks(prev => {
      const index = prev.findIndex(block => block.id === afterBlockId);
      const newBlocks = [...prev];
      newBlocks.splice(index + 1, 0, newBlock);
      return newBlocks;
    });
    
    changeInteractionState('default');
  }, [changeInteractionState]);

  // ブロックタイプのデフォルトコンテンツを取得
  const getDefaultBlockContent = (type: Block['type']) => {
    switch (type) {
      case 'divider':
        return null;
      case 'table':
        return {
          rows: [
            ['ヘッダー1', 'ヘッダー2', 'ヘッダー3'],
            ['セル1', 'セル2', 'セル3']
          ]
        };
      case 'toggle':
        return {
          title: 'トグルタイトル',
          content: '内容を入力...',
          isOpen: false
        };
      case 'callout':
        return {
          type: 'info',
          content: '重要な情報を入力...'
        };
      case 'todo':
        return [
          { id: '1', text: 'タスク1', completed: false }
        ];
      case 'list':
        return ['リスト項目1'];
      case 'math':
        return 'E = mc^2';
      default:
        return '';
    }
  };

  // 既存コンテンツを新しいブロックタイプに適応的に変換
  const convertContentToNewType = useCallback((currentContent: any, currentType: Block['type'], newType: Block['type']): any => {
    // 既存コンテンツの抽出
    let textContent = '';
    
    if (typeof currentContent === 'string') {
      textContent = currentContent;
    } else if (Array.isArray(currentContent)) {
      if (currentType === 'list') {
        textContent = currentContent.join('\n');
      } else if (currentType === 'todo') {
        textContent = currentContent.map((item: any) => item.text || '').join('\n');
      }
    } else if (currentContent && typeof currentContent === 'object') {
      if (currentType === 'toggle') {
        textContent = `${currentContent.title || ''}\n${currentContent.content || ''}`;
      } else if (currentType === 'callout') {
        textContent = currentContent.content || '';
      } else if (currentType === 'table') {
        textContent = currentContent.rows ? currentContent.rows.map((row: string[]) => row.join(' | ')).join('\n') : '';
      }
    }

    // 新しいタイプに応じてコンテンツを変換
    switch (newType) {
      case 'list':
        return textContent ? textContent.split('\n').filter(line => line.trim()) : [''];
      case 'todo':
        return textContent 
          ? textContent.split('\n').filter(line => line.trim()).map((line, index) => ({
              id: (index + 1).toString(),
              text: line.trim(),
              completed: false
            }))
          : [{ id: '1', text: '', completed: false }];
      case 'toggle':
        const lines = textContent.split('\n').filter(line => line.trim());
        return {
          title: lines[0] || 'トグルタイトル',
          content: lines.slice(1).join('\n') || '内容を入力...',
          isOpen: false
        };
      case 'callout':
        return {
          type: 'info',
          content: textContent || '重要な情報を入力...'
        };
      case 'table':
        const tableLines = textContent.split('\n').filter(line => line.trim());
        if (tableLines.length > 0) {
          return {
            rows: [
              ['ヘッダー1', 'ヘッダー2', 'ヘッダー3'],
              ...tableLines.map(line => [line, '', ''])
            ]
          };
        }
        return getDefaultBlockContent('table');
      case 'divider':
        return null;
      default:
        return textContent || getDefaultBlockContent(newType);
    }
  }, []);

  // ブロックの削除
  const deleteBlock = useCallback((blockId: string) => {
    setBlocks(prev => {
      if (prev.length <= 1) return prev;
      const newBlocks = prev.filter(block => block.id !== blockId);
      return newBlocks;
    });
    changeInteractionState('default');
  }, [changeInteractionState]);

  // ブロックの複製
  const duplicateBlock = useCallback((blockId: string) => {
    setBlocks(prev => {
      const blockIndex = prev.findIndex(block => block.id === blockId);
      if (blockIndex === -1) return prev;
      
      const originalBlock = prev[blockIndex];
      const duplicatedBlock: Block = {
        ...originalBlock,
        id: Date.now().toString(),
      };
      
      const newBlocks = [...prev];
      newBlocks.splice(blockIndex + 1, 0, duplicatedBlock);
      return newBlocks;
    });
    changeInteractionState('default');
  }, [changeInteractionState]);

  // ブロックタイプの変換（コンテンツ保持）
  const convertBlockType = useCallback((blockId: string, newType: Block['type']) => {
    setBlocks(prev => {
      const newBlocks = prev.map(block => {
        if (block.id === blockId) {
          const convertedContent = convertContentToNewType(block.content, block.type, newType);
          return {
            ...block,
            type: newType,
            content: convertedContent
          };
        }
        return block;
      });
      return newBlocks;
    });
    changeInteractionState('default');
  }, [changeInteractionState, convertContentToNewType]);

  // ブロックの移動
  const moveBlock = useCallback((draggedId: string, targetId: string, position: 'before' | 'after') => {
    setBlocks(prev => {
      const draggedIndex = prev.findIndex(block => block.id === draggedId);
      const targetIndex = prev.findIndex(block => block.id === targetId);
      
      if (draggedIndex === -1 || targetIndex === -1) return prev;
      
      const newBlocks = [...prev];
      const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
      
      const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
      newBlocks.splice(insertIndex, 0, draggedBlock);
      
      return newBlocks;
    });
  }, []);

  // ブロックホバーハンドラー
  const handleBlockHover = useCallback((blockId: string, isEntering: boolean) => {
    if (interactionState === 'default' || interactionState === 'blockHover') {
      setHoveredBlockId(isEntering ? blockId : null);
      changeInteractionState(isEntering ? 'blockHover' : 'default');
    }
  }, [interactionState, changeInteractionState]);

  // プラスボタンクリック
  const handlePlusClick = useCallback((blockId: string) => {
    addBlock(blockId);
  }, [addBlock]);

  // ブロックメニューハンドラー
  const handleBlockMenuClick = useCallback((blockId: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    setSelectedBlockId(blockId);
    setBlockMenuPosition({ x: rect.right + 10, y: rect.top });
    changeInteractionState('blockMenu');
    setShowBlockMenu(true);
  }, [changeInteractionState]);

  // ドラッグ開始
  const handleDragStart = useCallback((e: React.DragEvent, blockId: string) => {
    setDraggedBlockId(blockId);
    changeInteractionState('dragDrop');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', blockId);
  }, [changeInteractionState]);

  // ドラッグオーバー
  const handleDragOver = useCallback((e: React.DragEvent, blockId: string) => {
    if (interactionState === 'dragDrop') {
      e.preventDefault();
      setDragOverBlockId(blockId);
    }
  }, [interactionState]);

  // ドロップ
  const handleDrop = useCallback((e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain');
    
    if (draggedId && draggedId !== targetBlockId && interactionState === 'dragDrop') {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      const midPoint = rect.top + rect.height / 2;
      const position = e.clientY < midPoint ? 'before' : 'after';
      
      moveBlock(draggedId, targetBlockId, position);
    }
    
    setDraggedBlockId(null);
    setDragOverBlockId(null);
    changeInteractionState('default');
  }, [interactionState, moveBlock, changeInteractionState]);

  // ドラッグ終了
  const handleDragEnd = useCallback(() => {
    setDraggedBlockId(null);
    setDragOverBlockId(null);
    changeInteractionState('default');
  }, [changeInteractionState]);

  // テキスト選択ハンドラー
  const handleTextSelection = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      const selectedText = selection.toString().trim();
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      // 選択されたテキストがどのブロックにあるかを特定
      let blockElement = range.commonAncestorContainer;
      while (blockElement && blockElement.nodeType !== Node.ELEMENT_NODE) {
        blockElement = blockElement.parentNode;
      }
      
      const blockId = (blockElement as HTMLElement)?.closest('[data-block-id]')?.getAttribute('data-block-id');
      
      setSelectedText(selectedText);
      setSelectedTextBlockId(blockId || null);
      setFloatingToolbarPosition({
        x: rect.left + rect.width / 2,
        y: rect.top - 60
      });
      changeInteractionState('textSelection');
      setShowFloatingToolbar(true);
    } else if (interactionState === 'textSelection') {
      changeInteractionState('default');
    }
  }, [interactionState, changeInteractionState]);

  // スラッシュコマンドハンドラー
  const handleSlashCommand = useCallback((blockId: string, e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const text = target.textContent || '';
    
    // 空のブロックの行頭で/が入力された場合のみトリガー
    if (text === '/' && (interactionState === 'default' || interactionState === 'slashCommand')) {
      const rect = target.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const menuHeight = 400;
      
      // 画面下部の場合は上向きに表示
      const shouldShowAbove = rect.bottom + menuHeight > viewportHeight - 50;
      
      setSlashBlockId(blockId);
      setSlashMenuPosition({ 
        x: rect.left, 
        y: shouldShowAbove ? rect.top - menuHeight : rect.bottom + 5 
      });
      setSlashFilter('');
      changeInteractionState('slashCommand');
      setShowSlashMenu(true);
    } else if (interactionState === 'slashCommand' && text.startsWith('/')) {
      const filter = text.substring(1);
      setSlashFilter(filter);
    } else if (interactionState === 'slashCommand' && !text.startsWith('/')) {
      changeInteractionState('default');
    }
  }, [interactionState, changeInteractionState]);

  // スラッシュコマンド選択
  const handleSlashCommandSelect = useCallback((command: SlashCommand) => {
    if (slashBlockId) {
      if (command.category === 'media') {
        // メディアブロックの場合はファイル選択を開く
        if (fileInputRef.current) {
          fileInputRef.current.accept = command.blockType === 'image' ? 'image/*' : '*';
          fileInputRef.current.onchange = (e) => {
            const files = (e.target as HTMLInputElement).files;
            if (files) handleFileUpload(files, slashBlockId);
          };
          fileInputRef.current.click();
        }
      } else {
        // 通常のブロック変換
        updateBlock(slashBlockId, { 
          type: command.blockType,
          content: getDefaultBlockContent(command.blockType)
        });
      }
    }
    changeInteractionState('default');
  }, [slashBlockId, updateBlock, changeInteractionState, getDefaultBlockContent]);

  // AI処理
  const handleAIAction = useCallback(async (actionId: string) => {
    if (!selectedText.trim() || !selectedTextBlockId) return;

    const aiFunction = AI_FUNCTIONS.find(f => f.id === actionId);
    if (!aiFunction) return;

    setIsProcessingAI(true);
    setCurrentAIAction(actionId);
    setShowAIMenu(false);

    try {
      const result = await aiFunction.action(selectedText);
      
      setAIResult({
        original: selectedText,
        result: result,
        position: floatingToolbarPosition,
        blockId: selectedTextBlockId
      });
      
    } catch (error) {
      console.error('AI処理エラー:', error);
    } finally {
      setIsProcessingAI(false);
      setCurrentAIAction(null);
    }
  }, [selectedText, selectedTextBlockId, floatingToolbarPosition]);

  // AI結果の適用
  const handleAIResultAction = useCallback((action: 'replace' | 'insert' | 'discard') => {
    if (!aiResult) return;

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
      addBlock(aiResult.blockId, 'paragraph');
      // 新しいブロックにAI結果を設定
      setTimeout(() => {
        const newBlockId = Date.now().toString();
        updateBlock(newBlockId, { content: aiResult.result });
      }, 100);
    }
    
    setAIResult(null);
    changeInteractionState('default');
  }, [aiResult, addBlock, updateBlock, changeInteractionState]);

  // ファイルアップロード
  const handleFileUpload = useCallback((files: FileList | null, blockId: string) => {
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const imageUrl = e.target?.result as string;
          updateBlock(blockId, {
            type: 'image',
            content: {
              url: imageUrl,
              alt: file.name,
              caption: ''
            }
          });
        };
        reader.readAsDataURL(file);
      } else {
        const fileUrl = URL.createObjectURL(file);
        updateBlock(blockId, {
          type: 'file',
          content: {
            url: fileUrl,
            name: file.name,
            size: file.size,
            type: file.type
          }
        });
      }
    });

    if (onAddFiles) {
      onAddFiles(Array.from(files));
    }
  }, [updateBlock, onAddFiles]);

  // ファイルドラッグ&ドロップ
  const handleFileDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFile(true);
    }
  }, []);

  const handleFileDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
  }, []);

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    
    if (e.dataTransfer.files.length > 0 && blocks.length > 0) {
      // 最後のブロックにファイルを追加
      const lastBlockId = blocks[blocks.length - 1].id;
      handleFileUpload(e.dataTransfer.files, lastBlockId);
    }
  }, [blocks, handleFileUpload]);

  // フィルタされたスラッシュコマンド
  const filteredCommands = BLOCK_TYPES.filter(cmd =>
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

  // 外部クリックでメニューを閉じる
  useEffect(() => {
    const handleClickOutside = () => {
      if (interactionState !== 'textSelection') {
        changeInteractionState('default');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [interactionState, changeInteractionState]);

  // ブロックコンテンツのレンダリング
  const renderBlockContent = (block: Block) => {
    const commonProps = {
      'data-block-id': block.id,
      onMouseEnter: () => handleBlockHover(block.id, true),
      onMouseLeave: () => handleBlockHover(block.id, false),
      onDragOver: (e: React.DragEvent) => handleDragOver(e, block.id),
      onDrop: (e: React.DragEvent) => handleDrop(e, block.id)
    };

    const isHovered = hoveredBlockId === block.id && (interactionState === 'blockHover' || interactionState === 'default');
    const isDraggedOver = dragOverBlockId === block.id && interactionState === 'dragDrop';
    const isDraggedBlock = draggedBlockId === block.id;

    const renderBlockControls = () => (
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute left-0 top-0 flex items-center gap-1 -ml-16 mt-1 z-10"
          >
            <Button
              size="sm"
              variant="ghost"
              className="w-6 h-6 p-0 hover:bg-primary/10 rounded"
              onClick={() => handlePlusClick(block.id)}
            >
              <Plus className="h-3 w-3" />
            </Button>
            
            <Button
              size="sm"
              variant="ghost"
              className="w-6 h-6 p-0 hover:bg-muted rounded cursor-grab active:cursor-grabbing"
              draggable
              onDragStart={(e) => handleDragStart(e, block.id)}
              onDragEnd={handleDragEnd}
              onClick={(e) => handleBlockMenuClick(block.id, e)}
            >
              <GripVertical className="h-3 w-3" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    );

    switch (block.type) {
      case 'paragraph':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div
              contentEditable
              suppressContentEditableWarning
              className="min-h-[1.5rem] p-2 outline-none focus:bg-muted/30 rounded whitespace-pre-wrap"
              placeholder={placeholder || "テキストを入力..."}
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              onKeyUp={(e) => {
                handleSlashCommand(block.id, e as any);
                handleTextSelection();
              }}
              onMouseUp={handleTextSelection}
              dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
            />
          </div>
        );

      case 'heading1':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <h1
              contentEditable
              suppressContentEditableWarning
              className="text-2xl font-bold p-2 outline-none focus:bg-muted/30 rounded min-h-[2rem] whitespace-pre-wrap"
              placeholder="見出し1"
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              onKeyUp={handleTextSelection}
              onMouseUp={handleTextSelection}
              dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
            />
          </div>
        );

      case 'heading2':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <h2
              contentEditable
              suppressContentEditableWarning
              className="text-xl font-semibold p-2 outline-none focus:bg-muted/30 rounded min-h-[1.75rem] whitespace-pre-wrap"
              placeholder="見出し2"
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              onKeyUp={handleTextSelection}
              onMouseUp={handleTextSelection}
              dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
            />
          </div>
        );

      case 'heading3':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <h3
              contentEditable
              suppressContentEditableWarning
              className="text-lg font-medium p-2 outline-none focus:bg-muted/30 rounded min-h-[1.5rem] whitespace-pre-wrap"
              placeholder="見出し3"
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              onKeyUp={handleTextSelection}
              onMouseUp={handleTextSelection}
              dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
            />
          </div>
        );

      case 'list':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div className="p-2">
              {(block.content as string[]).map((item, index) => (
                <div key={`${block.id}-item-${index}`} className="flex items-start gap-2 mb-1">
                  <span className="text-muted-foreground mt-1">•</span>
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    className="flex-1 outline-none focus:bg-muted/30 rounded px-1 whitespace-pre-wrap"
                    onBlur={(e) => {
                      const newItems = [...(block.content as string[])];
                      newItems[index] = e.target.textContent || '';
                      updateBlock(block.id, { content: newItems });
                    }}
                    dangerouslySetInnerHTML={{ __html: item.replace(/\n/g, '<br>') }}
                  />
                  {(block.content as string[]).length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                      onClick={() => {
                        const newItems = (block.content as string[]).filter((_, i) => i !== index);
                        updateBlock(block.id, { content: newItems });
                      }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground mt-1"
                onClick={() => {
                  const newItems = [...(block.content as string[]), ''];
                  updateBlock(block.id, { content: newItems });
                }}
              >
                <Plus className="h-3 w-3 mr-1" />
                項目を追加
              </Button>
            </div>
          </div>
        );

      case 'todo':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div className="p-2">
              {(block.content as Array<{id: string, text: string, completed: boolean}>).map((todo, index) => (
                <div key={`${block.id}-todo-${todo.id}`} className="flex items-start gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={(e) => {
                      const newTodos = [...(block.content as Array<{id: string, text: string, completed: boolean}>)];
                      newTodos[index] = { ...todo, completed: e.target.checked };
                      updateBlock(block.id, { content: newTodos });
                    }}
                    className="mt-1"
                  />
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    className={`flex-1 outline-none focus:bg-muted/30 rounded px-1 whitespace-pre-wrap ${todo.completed ? 'line-through text-muted-foreground' : ''}`}
                    onBlur={(e) => {
                      const newTodos = [...(block.content as Array<{id: string, text: string, completed: boolean}>)];
                      newTodos[index] = { ...todo, text: e.target.textContent || '' };
                      updateBlock(block.id, { content: newTodos });
                    }}
                    dangerouslySetInnerHTML={{ __html: todo.text.replace(/\n/g, '<br>') }}
                  />
                  {(block.content as Array<any>).length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                      onClick={() => {
                        const newTodos = (block.content as Array<any>).filter((_, i) => i !== index);
                        updateBlock(block.id, { content: newTodos });
                      }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground mt-1"
                onClick={() => {
                  const newTodos = [...(block.content as Array<any>), { id: Date.now().toString(), text: '', completed: false }];
                  updateBlock(block.id, { content: newTodos });
                }}
              >
                <Plus className="h-3 w-3 mr-1" />
                タスクを追加
              </Button>
            </div>
          </div>
        );

      case 'quote':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <blockquote className="border-l-4 border-primary/30 pl-4 py-2 bg-muted/20 italic">
              <div
                contentEditable
                suppressContentEditableWarning
                className="outline-none focus:bg-muted/30 rounded p-1 min-h-[1.5rem] whitespace-pre-wrap"
                placeholder="引用テキスト..."
                onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
                onKeyUp={handleTextSelection}
                onMouseUp={handleTextSelection}
                dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
              />
            </blockquote>
          </div>
        );

      case 'code':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <pre className="bg-muted/50 p-4 rounded-lg overflow-x-auto">
              <code
                contentEditable
                suppressContentEditableWarning
                className="outline-none font-mono text-sm block min-h-[1.5rem] whitespace-pre-wrap"
                placeholder="コードを入力..."
                onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
                onKeyUp={handleTextSelection}
                onMouseUp={handleTextSelection}
                dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
              />
            </pre>
          </div>
        );

      case 'table':
        const tableContent = block.content as { rows: string[][] };
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div className="p-2">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-border rounded-lg">
                  <tbody>
                    {tableContent.rows.map((row, rowIndex) => (
                      <tr key={`${block.id}-row-${rowIndex}`} className={rowIndex === 0 ? 'bg-muted/30' : ''}>
                        {row.map((cell, cellIndex) => (
                          <td key={`${block.id}-cell-${rowIndex}-${cellIndex}`} className="border border-border p-3">
                            <div
                              contentEditable
                              suppressContentEditableWarning
                              className="outline-none min-h-[1.5rem] whitespace-pre-wrap"
                              onBlur={(e) => {
                                const newRows = [...tableContent.rows];
                                newRows[rowIndex][cellIndex] = e.target.textContent || '';
                                updateBlock(block.id, { content: { rows: newRows } });
                              }}
                              dangerouslySetInnerHTML={{ __html: cell.replace(/\n/g, '<br>') }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex gap-2 mt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const newRows = [...tableContent.rows, new Array(tableContent.rows[0].length).fill('')];
                    updateBlock(block.id, { content: { rows: newRows } });
                  }}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  行を追加
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const newRows = tableContent.rows.map(row => [...row, '']);
                    updateBlock(block.id, { content: { rows: newRows } });
                  }}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  列を追加
                </Button>
              </div>
            </div>
          </div>
        );

      case 'math':
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div className="math-block p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
              <div
                contentEditable
                suppressContentEditableWarning
                className="text-lg font-mono outline-none whitespace-pre-wrap"
                placeholder="E = mc^2"
                onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
                dangerouslySetInnerHTML={{ __html: (block.content || '').replace(/\n/g, '<br>') }}
              />
              <div className="text-xs text-muted-foreground mt-2">LaTeX形式で数式を入力</div>
            </div>
          </div>
        );

      case 'divider':
        return (
          <div key={block.id} {...commonProps} className={`group relative my-6 ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <hr className="border-t-2 border-muted" />
          </div>
        );

      case 'toggle':
        const toggleContent = block.content as { title: string, content: string, isOpen: boolean };
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <details open={toggleContent.isOpen} className="border border-border rounded-lg">
              <summary 
                className="p-3 cursor-pointer hover:bg-muted/30 font-medium flex items-center gap-2"
                onClick={(e) => {
                  e.preventDefault();
                  updateBlock(block.id, { 
                    content: { ...toggleContent, isOpen: !toggleContent.isOpen } 
                  });
                }}
              >
                {toggleContent.isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                <div
                  contentEditable
                  suppressContentEditableWarning
                  className="outline-none flex-1 whitespace-pre-wrap"
                  onClick={(e) => e.stopPropagation()}
                  onBlur={(e) => updateBlock(block.id, { 
                    content: { ...toggleContent, title: e.target.textContent || '' } 
                  })}
                  dangerouslySetInnerHTML={{ __html: (toggleContent.title || '').replace(/\n/g, '<br>') }}
                />
              </summary>
              {toggleContent.isOpen && (
                <div className="p-3 pt-0">
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    className="outline-none focus:bg-muted/30 rounded p-2 min-h-[1.5rem] whitespace-pre-wrap"
                    placeholder="内容を入力..."
                    onBlur={(e) => updateBlock(block.id, { 
                      content: { ...toggleContent, content: e.target.textContent || '' } 
                    })}
                    dangerouslySetInnerHTML={{ __html: (toggleContent.content || '').replace(/\n/g, '<br>') }}
                  />
                </div>
              )}
            </details>
          </div>
        );

      case 'callout':
        const calloutContent = block.content as { type: 'info' | 'warning' | 'error', content: string };
        const calloutConfig = {
          info: { bg: 'bg-blue-50', border: 'border-blue-400', icon: '💡', color: 'text-blue-800' },
          warning: { bg: 'bg-yellow-50', border: 'border-yellow-400', icon: '⚠️', color: 'text-yellow-800' },
          error: { bg: 'bg-red-50', border: 'border-red-400', icon: '❌', color: 'text-red-800' }
        };
        const config = calloutConfig[calloutContent.type];
        
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div className={`callout p-4 border-l-4 ${config.border} ${config.bg} rounded-r-lg`}>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-5 h-5 mt-0.5">{config.icon}</div>
                <div className="flex-1">
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    className={`outline-none ${config.color} min-h-[1.5rem] whitespace-pre-wrap`}
                    placeholder="重要な情報を入力..."
                    onBlur={(e) => updateBlock(block.id, { 
                      content: { ...calloutContent, content: e.target.textContent || '' } 
                    })}
                    onKeyUp={handleTextSelection}
                    onMouseUp={handleTextSelection}
                    dangerouslySetInnerHTML={{ __html: (calloutContent.content || '').replace(/\n/g, '<br>') }}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 'image':
        const imageContent = block.content as { url: string, alt: string, caption: string };
        if (!imageContent?.url) {
          return (
            <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
              {renderBlockControls()}
              <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center">
                <Image className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">画像をアップロード</p>
                <Button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = 'image/*';
                      fileInputRef.current.onchange = (e) => {
                        const files = (e.target as HTMLInputElement).files;
                        if (files) handleFileUpload(files, block.id);
                      };
                      fileInputRef.current.click();
                    }
                  }}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  画像を選択
                </Button>
              </div>
            </div>
          );
        }
        
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div>
              <img src={imageContent.url} alt={imageContent.alt} className="max-w-full h-auto rounded-lg border" />
              <input
                type="text"
                placeholder="キャプションを追加..."
                value={imageContent.caption || ''}
                onChange={(e) => updateBlock(block.id, { 
                  content: { ...imageContent, caption: e.target.value } 
                })}
                className="w-full mt-2 p-2 text-sm text-center bg-transparent border-none outline-none text-muted-foreground"
              />
            </div>
          </div>
        );

      case 'file':
        const fileContent = block.content as { url: string, name: string, size: number, type: string };
        if (!fileContent?.url) {
          return (
            <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
              {renderBlockControls()}
              <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center">
                <Paperclip className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">ファイルをアップロード</p>
                <Button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = '*';
                      fileInputRef.current.onchange = (e) => {
                        const files = (e.target as HTMLInputElement).files;
                        if (files) handleFileUpload(files, block.id);
                      };
                      fileInputRef.current.click();
                    }
                  }}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  ファイルを選択
                </Button>
              </div>
            </div>
          );
        }
        
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div 
              className="file-attachment flex items-center gap-3 p-4 bg-muted/30 hover:bg-muted/50 rounded-lg cursor-pointer transition-colors border border-dashed"
              onClick={() => {
                const a = document.createElement('a');
                a.href = fileContent.url;
                a.download = fileContent.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
              }}
            >
              <FileText className="h-6 w-6 text-muted-foreground" />
              <div className="flex-1">
                <div className="font-medium">{fileContent.name}</div>
                <div className="text-sm text-muted-foreground">
                  {(fileContent.size / 1024).toFixed(1)} KB • クリックしてダウンロード
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div key={block.id} {...commonProps} className={`group relative ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'border-l-2 border-primary bg-primary/5' : ''}`}>
            {renderBlockControls()}
            <div className="p-2 text-muted-foreground">未実装のブロックタイプ: {block.type}</div>
          </div>
        );
    }
  };

  return (
    <div className="relative w-full">
      {/* 隠しファイル入力 */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
      />

      {/* ファイルドラッグ&ドロップオーバーレイ */}
      {isDraggingFile && (
        <div className="absolute inset-0 z-50 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center">
          <div className="text-center">
            <Upload className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="text-primary font-medium">ファイルをドロップしてください</p>
            <p className="text-sm text-muted-foreground">画像やファイルが本文に埋め込まれます</p>
          </div>
        </div>
      )}

      {/* メインエディタ（没入型デザイン + 下部余裕） */}
      <div
        ref={editorRef}
        className="min-h-[500px] w-full p-8 pb-32 focus:outline-none bg-transparent"
        onDragOver={handleFileDragOver}
        onDragLeave={handleFileDragLeave}
        onDrop={handleFileDrop}
      >
        <div className="space-y-2 max-w-none">
          {blocks.map(renderBlockContent)}
        </div>
        
        {/* 最後にブロックを追加するためのボタン */}
        <div className="mt-8 pl-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => blocks.length > 0 && addBlock(blocks[blocks.length - 1].id)}
          >
            <Plus className="h-4 w-4 mr-2" />
            ブロックを追加
          </Button>
        </div>
      </div>

      {/* スラッシュコマンドメニュー */}
      <AnimatePresence>
        {showSlashMenu && interactionState === 'slashCommand' && (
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
                            onClick={() => handleSlashCommandSelect(command)}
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
                            onClick={() => handleSlashCommandSelect(command)}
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
                            onClick={() => handleSlashCommandSelect(command)}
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
                            onClick={() => handleSlashCommandSelect(command)}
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
        {showBlockMenu && interactionState === 'blockMenu' && (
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
            <Card className="p-1 shadow-lg border">
              <div
                onMouseEnter={() => setShowBlockTypeMenu(false)}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => selectedBlockId && duplicateBlock(selectedBlockId)}
                >
                  <Copy className="h-3 w-3 mr-2" />
                  複製
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-destructive hover:text-destructive"
                  onClick={() => selectedBlockId && deleteBlock(selectedBlockId)}
                  disabled={blocks.length <= 1}
                >
                  <Trash2 className="h-3 w-3 mr-2" />
                  削除
                </Button>
              </div>
              <div className="relative">
                <div
                  onMouseEnter={() => setShowBlockTypeMenu(true)}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between"
                  >
                    <div className="flex items-center">
                      <RefreshCw className="h-3 w-3 mr-2" />
                      ブロックタイプ変換
                    </div>
                    <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
                
                {/* ブロックタイプ変換サブメニュー */}
                <AnimatePresence>
                  {showBlockTypeMenu && (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="absolute left-full top-0 ml-1 w-64 max-h-80 overflow-y-auto"
                      onMouseEnter={() => setShowBlockTypeMenu(true)}
                      onMouseLeave={() => setShowBlockTypeMenu(false)}
                    >
                      <Card className="p-2 shadow-lg border">
                        <div className="space-y-3">
                          {/* 基本ブロック */}
                          <div>
                            <div className="text-xs font-medium text-muted-foreground mb-1 px-1">基本</div>
                            <div className="space-y-1">
                              {BLOCK_TYPES.filter(cmd => cmd.category === 'basic').map((command) => (
                                <Button
                                  key={command.id}
                                  variant="ghost"
                                  size="sm"
                                  className="w-full justify-start h-auto p-2 text-left hover:bg-muted/50"
                                  onClick={() => selectedBlockId && convertBlockType(selectedBlockId, command.blockType)}
                                >
                                  <command.icon className="h-3 w-3 mr-2 text-muted-foreground flex-shrink-0" />
                                  <div className="text-xs">{command.title}</div>
                                </Button>
                              ))}
                            </div>
                          </div>

                          {/* 高度なブロック */}
                          <div>
                            <div className="text-xs font-medium text-muted-foreground mb-1 px-1">高度</div>
                            <div className="space-y-1">
                              {BLOCK_TYPES.filter(cmd => cmd.category === 'advanced').map((command) => (
                                <Button
                                  key={command.id}
                                  variant="ghost"
                                  size="sm"
                                  className="w-full justify-start h-auto p-2 text-left hover:bg-muted/50"
                                  onClick={() => selectedBlockId && convertBlockType(selectedBlockId, command.blockType)}
                                >
                                  <command.icon className="h-3 w-3 mr-2 text-muted-foreground flex-shrink-0" />
                                  <div className="text-xs">{command.title}</div>
                                </Button>
                              ))}
                            </div>
                          </div>

                          {/* その他ブロック */}
                          <div>
                            <div className="text-xs font-medium text-muted-foreground mb-1 px-1">その他</div>
                            <div className="space-y-1">
                              {BLOCK_TYPES.filter(cmd => cmd.category === 'other').map((command) => (
                                <Button
                                  key={command.id}
                                  variant="ghost"
                                  size="sm"
                                  className="w-full justify-start h-auto p-2 text-left hover:bg-muted/50"
                                  onClick={() => selectedBlockId && convertBlockType(selectedBlockId, command.blockType)}
                                >
                                  <command.icon className="h-3 w-3 mr-2 text-muted-foreground flex-shrink-0" />
                                  <div className="text-xs">{command.title}</div>
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* フローティングツールバー */}
      <AnimatePresence>
        {showFloatingToolbar && interactionState === 'textSelection' && !isProcessingAI && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed z-50"
            style={{
              left: Math.max(10, Math.min(floatingToolbarPosition.x - 200, window.innerWidth - 400)),
              top: Math.max(10, floatingToolbarPosition.y)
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
                      {AI_FUNCTIONS.map((aiFunc) => (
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
              left: Math.max(10, Math.min(floatingToolbarPosition.x - 100, window.innerWidth - 200)),
              top: Math.max(10, floatingToolbarPosition.y)
            }}
          >
            <Card className="bg-primary/5 border-primary/20 shadow-lg">
              <div className="flex items-center p-4 gap-3">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <div>
                  <div className="text-sm font-medium">AI処理中...</div>
                  <div className="text-xs text-muted-foreground">
                    {AI_FUNCTIONS.find(f => f.id === currentAIAction)?.title}を実行しています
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
              top: Math.max(10, aiResult.position.y + 50)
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
    </div>
  );
}