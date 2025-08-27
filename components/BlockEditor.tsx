import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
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
  FileText
} from 'lucide-react';

interface Block {
  id: string;
  type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'list' | 'todo' | 'quote' | 'code' | 'table' | 'math' | 'divider' | 'toggle' | 'callout' | 'image' | 'file';
  content: any;
  metadata?: any;
}

interface BlockEditorProps {
  initialBlocks?: Block[];
  onChange: (blocks: Block[]) => void;
  onAddFiles?: (files: File[]) => void;
  placeholder?: string;
}

const BLOCK_TYPES = [
  { id: 'paragraph', icon: Type, label: 'テキスト', description: '通常のテキストを入力' },
  { id: 'heading1', icon: Heading1, label: '見出し1', description: '大見出し' },
  { id: 'heading2', icon: Heading2, label: '見出し2', description: '中見出し' },
  { id: 'heading3', icon: Heading3, label: '見出し3', description: '小見出し' },
  { id: 'list', icon: List, label: '箇条書き', description: '順序なしリスト' },
  { id: 'todo', icon: CheckSquare, label: 'ToDoリスト', description: 'チェックリスト' },
  { id: 'quote', icon: Quote, label: '引用', description: '引用ブロック' },
  { id: 'code', icon: Code, label: 'コード', description: 'コードブロック' },
  { id: 'table', icon: Table, label: 'テーブル', description: '表を作成' },
  { id: 'math', icon: Sigma, label: '数式', description: 'LaTeX数式' },
  { id: 'divider', icon: Minus, label: '区切り線', description: 'セクション区切り' },
  { id: 'toggle', icon: ChevronRight, label: 'トグル', description: '折りたたみ可能' },
  { id: 'callout', icon: Lightbulb, label: 'コールアウト', description: '重要な情報' },
  { id: 'image', icon: Image, label: '画像', description: '画像をアップロード' },
  { id: 'file', icon: Paperclip, label: 'ファイル', description: 'ファイルを添付' }
];

export function BlockEditor({ initialBlocks = [], onChange, onAddFiles, placeholder }: BlockEditorProps) {
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks.length > 0 ? initialBlocks : [
    { id: '1', type: 'paragraph', content: '' }
  ]);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState<string | null>(null);
  const [showBlockMenu, setShowBlockMenu] = useState<string | null>(null);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ブロックの更新
  const updateBlock = useCallback((blockId: string, updates: Partial<Block>) => {
    setBlocks(prev => {
      const newBlocks = prev.map(block => 
        block.id === blockId ? { ...block, ...updates } : block
      );
      onChange(newBlocks);
      return newBlocks;
    });
  }, [onChange]);

  // ブロックの追加
  const addBlock = useCallback((afterBlockId: string, type: Block['type'] = 'paragraph') => {
    const newBlock: Block = {
      id: Date.now().toString(),
      type,
      content: type === 'divider' ? null : (type === 'table' ? {
        rows: [
          ['ヘッダー1', 'ヘッダー2', 'ヘッダー3'],
          ['セル1', 'セル2', 'セル3']
        ]
      } : type === 'toggle' ? {
        title: 'トグルタイトル',
        content: '内容を入力...',
        isOpen: false
      } : type === 'callout' ? {
        type: 'info',
        content: '重要な情報を入力...'
      } : type === 'todo' ? [
        { id: '1', text: 'タスク1', completed: false }
      ] : type === 'list' ? [
        'リスト項目1'
      ] : '')
    };

    setBlocks(prev => {
      const index = prev.findIndex(block => block.id === afterBlockId);
      const newBlocks = [...prev];
      newBlocks.splice(index + 1, 0, newBlock);
      onChange(newBlocks);
      return newBlocks;
    });
    setShowAddMenu(null);
  }, [onChange]);

  // ブロックの削除
  const deleteBlock = useCallback((blockId: string) => {
    setBlocks(prev => {
      if (prev.length <= 1) return prev;
      const newBlocks = prev.filter(block => block.id !== blockId);
      onChange(newBlocks);
      return newBlocks;
    });
    setShowBlockMenu(null);
  }, [onChange]);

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
      onChange(newBlocks);
      return newBlocks;
    });
    setShowBlockMenu(null);
  }, [onChange]);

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
      
      onChange(newBlocks);
      return newBlocks;
    });
  }, [onChange]);

  // ドラッグ&ドロップハンドラー
  const handleDragStart = useCallback((e: React.DragEvent, blockId: string) => {
    setDraggedBlockId(blockId);
    setIsDragging(true);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', blockId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, blockId: string) => {
    e.preventDefault();
    setDragOverBlockId(blockId);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetBlockId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain');
    
    if (draggedId && draggedId !== targetBlockId) {
      // ドロップ位置を判定（上半分なら before、下半分なら after）
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      const midPoint = rect.top + rect.height / 2;
      const position = e.clientY < midPoint ? 'before' : 'after';
      
      moveBlock(draggedId, targetBlockId, position);
    }
    
    setDraggedBlockId(null);
    setDragOverBlockId(null);
    setIsDragging(false);
  }, [moveBlock]);

  const handleDragEnd = useCallback(() => {
    setDraggedBlockId(null);
    setDragOverBlockId(null);
    setIsDragging(false);
  }, []);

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

  // 各ブロックタイプのレンダリング
  const renderBlock = useCallback((block: Block) => {
    const isHovered = hoveredBlockId === block.id;
    const isDraggedOver = dragOverBlockId === block.id;
    const isDraggedBlock = draggedBlockId === block.id;

    return (
      <div
        key={block.id}
        className={`relative group ${isDraggedBlock ? 'opacity-50' : ''} ${isDraggedOver ? 'bg-primary/5 border-l-2 border-primary' : ''}`}
        onMouseEnter={() => setHoveredBlockId(block.id)}
        onMouseLeave={() => setHoveredBlockId(null)}
        onDragOver={(e) => handleDragOver(e, block.id)}
        onDrop={(e) => handleDrop(e, block.id)}
      >
        {/* ホバー時のコントロール */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute left-0 top-0 flex items-center gap-1 -ml-16 mt-1 z-10"
            >
              {/* プラスボタン */}
              <Button
                size="sm"
                variant="ghost"
                className="w-6 h-6 p-0 hover:bg-primary/10 rounded"
                onClick={() => setShowAddMenu(showAddMenu === block.id ? null : block.id)}
              >
                <Plus className="h-3 w-3" />
              </Button>
              
              {/* ドラッグハンドル */}
              <Button
                size="sm"
                variant="ghost"
                className="w-6 h-6 p-0 hover:bg-muted rounded cursor-grab active:cursor-grabbing"
                draggable
                onDragStart={(e) => handleDragStart(e, block.id)}
                onDragEnd={handleDragEnd}
                onClick={() => setShowBlockMenu(showBlockMenu === block.id ? null : block.id)}
              >
                <GripVertical className="h-3 w-3" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ブロック追加メニュー */}
        <AnimatePresence>
          {showAddMenu === block.id && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute left-0 top-8 z-20 w-64"
            >
              <Card className="p-2 shadow-lg border">
                <div className="grid gap-1 max-h-64 overflow-y-auto">
                  {BLOCK_TYPES.map(type => (
                    <Button
                      key={type.id}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start h-auto p-2"
                      onClick={() => addBlock(block.id, type.id as Block['type'])}
                    >
                      <type.icon className="h-4 w-4 mr-3 flex-shrink-0" />
                      <div className="text-left">
                        <div className="text-sm font-medium">{type.label}</div>
                        <div className="text-xs text-muted-foreground">{type.description}</div>
                      </div>
                    </Button>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ブロックメニュー */}
        <AnimatePresence>
          {showBlockMenu === block.id && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute left-0 top-8 z-20 w-48"
            >
              <Card className="p-1 shadow-lg border">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => duplicateBlock(block.id)}
                >
                  <Copy className="h-3 w-3 mr-2" />
                  複製
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-destructive hover:text-destructive"
                  onClick={() => deleteBlock(block.id)}
                  disabled={blocks.length <= 1}
                >
                  <Trash2 className="h-3 w-3 mr-2" />
                  削除
                </Button>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ブロックコンテンツ */}
        <div className="pl-2">
          {renderBlockContent(block)}
        </div>
      </div>
    );
  }, [blocks, hoveredBlockId, showAddMenu, showBlockMenu, draggedBlockId, dragOverBlockId, addBlock, deleteBlock, duplicateBlock, handleDragStart, handleDragEnd, handleDragOver, handleDrop]);

  // ブロックコンテンツのレンダリング
  const renderBlockContent = (block: Block) => {
    switch (block.type) {
      case 'paragraph':
        return (
          <div
            contentEditable
            suppressContentEditableWarning
            className="min-h-[1.5rem] p-2 outline-none focus:bg-muted/30 rounded"
            placeholder={placeholder || "テキストを入力..."}
            onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
            dangerouslySetInnerHTML={{ __html: block.content || '' }}
          />
        );

      case 'heading1':
        return (
          <h1
            contentEditable
            suppressContentEditableWarning
            className="text-2xl font-bold p-2 outline-none focus:bg-muted/30 rounded min-h-[2rem]"
            placeholder="見出し1"
            onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
            dangerouslySetInnerHTML={{ __html: block.content || '' }}
          />
        );

      case 'heading2':
        return (
          <h2
            contentEditable
            suppressContentEditableWarning
            className="text-xl font-semibold p-2 outline-none focus:bg-muted/30 rounded min-h-[1.75rem]"
            placeholder="見出し2"
            onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
            dangerouslySetInnerHTML={{ __html: block.content || '' }}
          />
        );

      case 'heading3':
        return (
          <h3
            contentEditable
            suppressContentEditableWarning
            className="text-lg font-medium p-2 outline-none focus:bg-muted/30 rounded min-h-[1.5rem]"
            placeholder="見出し3"
            onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
            dangerouslySetInnerHTML={{ __html: block.content || '' }}
          />
        );

      case 'list':
        return (
          <div className="p-2">
            {(block.content as string[]).map((item, index) => (
              <div key={index} className="flex items-start gap-2 mb-1">
                <span className="text-muted-foreground mt-1">•</span>
                <div
                  contentEditable
                  suppressContentEditableWarning
                  className="flex-1 outline-none focus:bg-muted/30 rounded px-1"
                  onBlur={(e) => {
                    const newItems = [...(block.content as string[])];
                    newItems[index] = e.target.textContent || '';
                    updateBlock(block.id, { content: newItems });
                  }}
                  dangerouslySetInnerHTML={{ __html: item }}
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
        );

      case 'todo':
        return (
          <div className="p-2">
            {(block.content as Array<{id: string, text: string, completed: boolean}>).map((todo, index) => (
              <div key={todo.id} className="flex items-start gap-2 mb-2">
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
                  className={`flex-1 outline-none focus:bg-muted/30 rounded px-1 ${todo.completed ? 'line-through text-muted-foreground' : ''}`}
                  onBlur={(e) => {
                    const newTodos = [...(block.content as Array<{id: string, text: string, completed: boolean}>)];
                    newTodos[index] = { ...todo, text: e.target.textContent || '' };
                    updateBlock(block.id, { content: newTodos });
                  }}
                  dangerouslySetInnerHTML={{ __html: todo.text }}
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
        );

      case 'quote':
        return (
          <blockquote className="border-l-4 border-primary/30 pl-4 py-2 bg-muted/20 italic">
            <div
              contentEditable
              suppressContentEditableWarning
              className="outline-none focus:bg-muted/30 rounded p-1 min-h-[1.5rem]"
              placeholder="引用テキスト..."
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              dangerouslySetInnerHTML={{ __html: block.content || '' }}
            />
          </blockquote>
        );

      case 'code':
        return (
          <pre className="bg-muted/50 p-4 rounded-lg overflow-x-auto">
            <code
              contentEditable
              suppressContentEditableWarning
              className="outline-none font-mono text-sm block min-h-[1.5rem]"
              placeholder="コードを入力..."
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              dangerouslySetInnerHTML={{ __html: block.content || '' }}
            />
          </pre>
        );

      case 'table':
        const tableContent = block.content as { rows: string[][] };
        return (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-border rounded-lg">
              <tbody>
                {tableContent.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex === 0 ? 'bg-muted/30' : ''}>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="border border-border p-3">
                        <div
                          contentEditable
                          suppressContentEditableWarning
                          className="outline-none min-h-[1.5rem]"
                          onBlur={(e) => {
                            const newRows = [...tableContent.rows];
                            newRows[rowIndex][cellIndex] = e.target.textContent || '';
                            updateBlock(block.id, { content: { rows: newRows } });
                          }}
                          dangerouslySetInnerHTML={{ __html: cell }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex gap-2 mt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const newRows = [...tableContent.rows, new Array(tableContent.rows[0].length).fill('')];
                  updateBlock(block.id, { content: { rows: newRows } });
                }}
              >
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
                列を追加
              </Button>
            </div>
          </div>
        );

      case 'math':
        return (
          <div className="math-block p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <div
              contentEditable
              suppressContentEditableWarning
              className="text-lg font-mono outline-none"
              placeholder="E = mc^2"
              onBlur={(e) => updateBlock(block.id, { content: e.target.textContent || '' })}
              dangerouslySetInnerHTML={{ __html: block.content || '' }}
            />
            <div className="text-xs text-muted-foreground mt-2">LaTeX形式で数式を入力</div>
          </div>
        );

      case 'divider':
        return <hr className="my-6 border-t-2 border-muted" />;

      case 'toggle':
        const toggleContent = block.content as { title: string, content: string, isOpen: boolean };
        return (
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
                className="outline-none flex-1"
                onClick={(e) => e.stopPropagation()}
                onBlur={(e) => updateBlock(block.id, { 
                  content: { ...toggleContent, title: e.target.textContent || '' } 
                })}
                dangerouslySetInnerHTML={{ __html: toggleContent.title }}
              />
            </summary>
            {toggleContent.isOpen && (
              <div className="p-3 pt-0">
                <div
                  contentEditable
                  suppressContentEditableWarning
                  className="outline-none focus:bg-muted/30 rounded p-2 min-h-[1.5rem]"
                  placeholder="内容を入力..."
                  onBlur={(e) => updateBlock(block.id, { 
                    content: { ...toggleContent, content: e.target.textContent || '' } 
                  })}
                  dangerouslySetInnerHTML={{ __html: toggleContent.content }}
                />
              </div>
            )}
          </details>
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
          <div className={`callout p-4 border-l-4 ${config.border} ${config.bg} rounded-r-lg`}>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-5 h-5 mt-0.5">{config.icon}</div>
              <div className="flex-1">
                <div
                  contentEditable
                  suppressContentEditableWarning
                  className={`outline-none ${config.color} min-h-[1.5rem]`}
                  placeholder="重要な情報を入力..."
                  onBlur={(e) => updateBlock(block.id, { 
                    content: { ...calloutContent, content: e.target.textContent || '' } 
                  })}
                  dangerouslySetInnerHTML={{ __html: calloutContent.content }}
                />
              </div>
            </div>
          </div>
        );

      case 'image':
        const imageContent = block.content as { url: string, alt: string, caption: string };
        if (!imageContent?.url) {
          return (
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
          );
        }
        
        return (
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
        );

      case 'file':
        const fileContent = block.content as { url: string, name: string, size: number, type: string };
        if (!fileContent?.url) {
          return (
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
          );
        }
        
        return (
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
        );

      default:
        return null;
    }
  };

  // 外部クリックでメニューを閉じる
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editorRef.current && !editorRef.current.contains(event.target as Node)) {
        setShowAddMenu(null);
        setShowBlockMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={editorRef} className="w-full max-w-none">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
      />
      
      <div className="space-y-2">
        {blocks.map(renderBlock)}
      </div>
      
      {/* 最後にブロックを追加するためのボタン */}
      <div className="mt-4 pl-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => addBlock(blocks[blocks.length - 1].id)}
        >
          <Plus className="h-4 w-4 mr-2" />
          ブロックを追加
        </Button>
      </div>
    </div>
  );
}