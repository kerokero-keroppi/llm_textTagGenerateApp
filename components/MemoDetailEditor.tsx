import React, { useState, useEffect, useRef } from 'react';
import { Memo, AttachedFile } from '../types/memo';
import { useAutoSave } from '../hooks/useAutoSave';
import { UnifiedWYSIWYGEditor } from './UnifiedWYSIWYGEditor';
import { FileUploader } from './FileUploader';
import { InspirationPanel } from './InspirationPanel';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader } from './ui/card';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  X, 
  Save, 
  Calendar, 
  Tag, 
  FileText, 
  Hash,
  Clock,
  Zap,
  CheckCircle,
  AlertCircle,
  Paperclip,
  Edit,
  Lightbulb,
  Undo2,
  Redo2,
  RotateCcw,
  Focus,
  Maximize2,
  Minimize2,
  Blocks
} from 'lucide-react';

interface Block {
  id: string;
  type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'list' | 'todo' | 'quote' | 'code' | 'table' | 'math' | 'divider' | 'toggle' | 'callout' | 'image' | 'file';
  content: any;
  metadata?: any;
}

interface MemoDetailEditorProps {
  memo: Memo;
  onUpdate: (id: string, updates: Partial<Memo>) => void;
  onClose: () => void;
  onAddFiles?: (memoId: string, files: AttachedFile[]) => void;
  onRemoveFile?: (memoId: string, fileId: string) => void;
  allMemos?: Memo[];
  onOpenMemo?: (memoId: string) => void;
  onCreateMemo?: (title: string) => string;
}

export function MemoDetailEditor({ 
  memo, 
  onUpdate, 
  onClose, 
  onAddFiles, 
  onRemoveFile,
  allMemos = [],
  onOpenMemo,
  onCreateMemo 
}: MemoDetailEditorProps) {
  const [title, setTitle] = useState(memo.title);
  const [blocks, setBlocks] = useState<Block[]>(() => {
    // 既存のコンテンツをブロックに変換
    if (memo.content.trim()) {
      try {
        const parsed = JSON.parse(memo.content);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // 通常のテキストの場合は段落ブロックに変換
        if (memo.content.trim()) {
          return [{
            id: '1',
            type: 'paragraph' as const,
            content: memo.content
          }];
        }
      }
    }
    return [{
      id: '1',
      type: 'paragraph' as const,
      content: ''
    }];
  });
  const [tags, setTags] = useState(memo.tags);
  const [attachedFiles, setAttachedFiles] = useState(memo.attachedFiles);
  const [newTag, setNewTag] = useState('');
  const [activeTab, setActiveTab] = useState<'content' | 'files'>('content');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [undoStack, setUndoStack] = useState<Block[][]>([]);
  const [redoStack, setRedoStack] = useState<Block[][]>([]);
  const undoStackRef = useRef(undoStack);
  const redoStackRef = useRef(redoStack);

  // 参照を最新に保つ
  useEffect(() => {
    undoStackRef.current = undoStack;
  }, [undoStack]);

  useEffect(() => {
    redoStackRef.current = redoStack;
  }, [redoStack]);

  // 現在の編集データ
  const currentData = {
    title: title.trim(),
    content: JSON.stringify(blocks),
    tags: tags.filter(tag => tag.trim()),
    attachedFiles,
  };

  // リアルタイム保存
  const { isSaving, lastSaved, hasUnsavedChanges, forceSave } = useAutoSave(
    currentData,
    {
      delay: 2000,
      onSave: () => {
        return new Promise((resolve) => {
          onUpdate(memo.id, currentData);
          setTimeout(resolve, 300);
        });
      }
    }
  );

  // Undo/Redo機能
  const saveToUndoStack = React.useCallback(() => {
    setUndoStack(prev => [...prev.slice(-19), blocks]);
    setRedoStack([]);
  }, [blocks]);

  const undo = React.useCallback(() => {
    if (undoStackRef.current.length > 0) {
      const prevBlocks = undoStackRef.current[undoStackRef.current.length - 1];
      const currentBlocks = blocks;
      
      setRedoStack(prev => [currentBlocks, ...prev]);
      setUndoStack(prev => prev.slice(0, -1));
      setBlocks(prevBlocks);
    }
  }, [blocks]);

  const redo = React.useCallback(() => {
    if (redoStackRef.current.length > 0) {
      const nextBlocks = redoStackRef.current[0];
      const currentBlocks = blocks;
      
      setUndoStack(prev => [...prev, currentBlocks]);
      setRedoStack(prev => prev.slice(1));
      setBlocks(nextBlocks);
    }
  }, [blocks]);

  // ブロック変更時の処理
  const handleBlocksChange = React.useCallback((newBlocks: Block[]) => {
    setBlocks(newBlocks);
  }, []);

  // 関連メモの計算
  const relatedMemos = React.useMemo(() => {
    if (!allMemos.length || !blocks.length) return [];

    const contentText = blocks
      .filter(block => typeof block.content === 'string')
      .map(block => block.content)
      .join(' ');

    return allMemos
      .filter(m => m.id !== memo.id)
      .map(otherMemo => {
        const commonTags = tags.filter(tag => otherMemo.tags.includes(tag));
        const tagSimilarity = commonTags.length / Math.max(tags.length, otherMemo.tags.length, 1);
        
        const titleWords = title.toLowerCase().split(/\s+/);
        const otherTitleWords = otherMemo.title.toLowerCase().split(/\s+/);
        const commonTitleWords = titleWords.filter(word => otherTitleWords.includes(word));
        const titleSimilarity = commonTitleWords.length / Math.max(titleWords.length, otherTitleWords.length, 1);
        
        const contentWords = contentText.toLowerCase().split(/\s+/).filter(word => word.length > 2);
        const otherContentWords = otherMemo.content.toLowerCase().split(/\s+/).filter(word => word.length > 2);
        const commonContentWords = contentWords.filter(word => otherContentWords.includes(word));
        const contentSimilarity = commonContentWords.length / Math.max(contentWords.length, otherContentWords.length, 1);
        
        const relevanceScore = (tagSimilarity * 0.4 + titleSimilarity * 0.3 + contentSimilarity * 0.3);
        
        let relevantExcerpt = '';
        if (commonTags.length > 0) {
          relevantExcerpt = `共通タグ: ${commonTags.join(', ')}。${otherMemo.content.substring(0, 80)}...`;
        } else if (commonContentWords.length > 0) {
          const sentences = otherMemo.content.split(/[。！？]/).filter(s => s.trim());
          const relevantSentence = sentences.find(sentence => 
            commonContentWords.some(word => sentence.toLowerCase().includes(word))
          );
          relevantExcerpt = relevantSentence ? `${relevantSentence.trim()}。` : otherMemo.content.substring(0, 80) + '...';
        } else {
          relevantExcerpt = otherMemo.content.substring(0, 80) + '...';
        }

        return {
          memo: otherMemo,
          relevanceScore,
          relevantExcerpt
        };
      })
      .filter(item => item.relevanceScore > 0.1)
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 5);
  }, [allMemos, memo.id, tags, title, blocks]);

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags(prev => [...prev, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(prev => prev.filter(tag => tag !== tagToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleFilesAdd = (files: AttachedFile[]) => {
    setAttachedFiles(prev => [...prev, ...files]);
    onAddFiles?.(memo.id, files);
  };

  const handleFileRemove = (fileId: string) => {
    setAttachedFiles(prev => prev.filter(file => file.id !== fileId));
    onRemoveFile?.(memo.id, fileId);
  };

  const handleCreateNewMemo = (title: string): string => {
    if (onCreateMemo) {
      return onCreateMemo(title);
    }
    return '';
  };

  const handleAddFilesToEditor = (files: File[]) => {
    const newAttachedFiles: AttachedFile[] = files.map(file => ({
      id: Date.now().toString() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
      uploadedAt: new Date()
    }));
    
    handleFilesAdd(newAttachedFiles);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // 統計情報の計算
  const contentText = blocks
    .filter(block => typeof block.content === 'string')
    .map(block => block.content)
    .join(' ');
  const wordCount = contentText.length;
  const blockCount = blocks.length;

  // キーボードショートカット
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 's') {
          e.preventDefault();
          forceSave();
        }
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        }
        if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
        }
        if (e.key === 'Escape') {
          onClose();
        }
        if (e.key === 'f') {
          e.preventDefault();
          toggleFullscreen();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [forceSave, undo, redo, onClose]);

  return (
    <div className={`fixed inset-0 bg-background z-50 flex ${isFullscreen ? 'p-0' : ''}`}>
      {/* 左サイドバー */}
      {!isFullscreen && (
        <div className="w-80 border-r bg-card/50 backdrop-blur-sm flex flex-col">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <h2 className="flex items-center gap-2">
                <Blocks className="h-4 w-4" />
                統合エディタ
              </h2>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={toggleFullscreen}
                  title="フルスクリーン (Ctrl+F)"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onClose}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* 保存状態とクイックアクション */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                    <span className="text-muted-foreground">保存中...</span>
                  </>
                ) : hasUnsavedChanges ? (
                  <>
                    <AlertCircle className="h-3 w-3 text-orange-500" />
                    <span className="text-orange-500">未保存</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    <span className="text-green-500">保存済み</span>
                  </>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={forceSave}
                  disabled={!hasUnsavedChanges || isSaving}
                  className="flex-1"
                >
                  <Save className="h-3 w-3 mr-1" />
                  保存
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={undo}
                  disabled={undoStack.length === 0}
                  title="元に戻す (Ctrl+Z)"
                >
                  <Undo2 className="h-3 w-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={redo}
                  disabled={redoStack.length === 0}
                  title="やり直し (Ctrl+Y)"
                >
                  <Redo2 className="h-3 w-3" />
                </Button>
              </div>
              
              {lastSaved && (
                <p className="text-xs text-muted-foreground text-center">
                  最終保存: {lastSaved.toLocaleTimeString('ja-JP')}
                </p>
              )}
            </div>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-6">
              {/* メタデータ */}
              <div>
                <h3 className="flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4" />
                  メタデータ
                </h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3 w-3" />
                    <span>作成: {memo.createdAt.toLocaleDateString('ja-JP')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    <span>更新: {memo.updatedAt.toLocaleDateString('ja-JP')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3" />
                    <span>ID: {memo.id.substring(0, 8)}...</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-3 w-3" />
                    <span>{wordCount} 文字</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Blocks className="h-3 w-3" />
                    <span>{blockCount} ブロック</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-3 w-3" />
                    <span>{attachedFiles.length} ファイル</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-3 w-3" />
                    <span>履歴: {undoStack.length}件</span>
                  </div>
                </div>
              </div>

              <Separator />

              {/* タグ管理 */}
              <div>
                <h3 className="flex items-center gap-2 mb-3">
                  <Tag className="h-4 w-4" />
                  タグ管理
                </h3>
                
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1">
                    {tags.map((tag, index) => (
                      <Badge
                        key={`${tag}-${index}`}
                        variant="secondary"
                        className="text-xs cursor-pointer hover:bg-destructive hover:text-destructive-foreground transition-colors"
                        onClick={() => handleRemoveTag(tag)}
                      >
                        {tag} ×
                      </Badge>
                    ))}
                  </div>
                  
                  <div className="flex gap-1">
                    <Input
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="新しいタグ..."
                      className="text-xs"
                      size="sm"
                    />
                    <Button
                      size="sm"
                      onClick={handleAddTag}
                      disabled={!newTag.trim()}
                    >
                      追加
                    </Button>
                  </div>
                </div>
              </div>

              <Separator />

              {/* インタラクションモデル説明 */}
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-3">
                  <div className="text-xs space-y-2">
                    <div className="font-medium text-primary mb-2">統合インタラクションモデル</div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ デフォルト状態：自由にテキスト入力・編集
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ ブロックホバー：+と⋮⋮アイコン表示
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ テキスト選択：フローティングツールバー
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ スラッシュコマンド：空ブロック行頭で/
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ ドラッグ&ドロップ：⋮⋮ドラッグで移動
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ AI結果プレビュー：置換・挿入・破棄
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ ブロックタイプ変換：コンテンツ保持
                    </div>
                    <div className="flex items-center gap-1 text-green-600">
                      ✅ Enter改行完全対応
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* キーボードショートカット */}
              <div>
                <h3 className="text-sm mb-3">ショートカット</h3>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div>Ctrl+S: 手動保存</div>
                  <div>Ctrl+Z: 元に戻す</div>
                  <div>Ctrl+Y: やり直し</div>
                  <div>Ctrl+F: フルスクリーン</div>
                  <div>Esc: 閉じる</div>
                  <div>/: 空ブロックでスラッシュコマンド</div>
                  <div>テキスト選択: AI+書式ツールバー</div>
                  <div>ホバー: +と⋮⋮ブロックコントロール</div>
                  <div>Enter/Shift+Enter: 改行保持</div>
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      )}

      {/* メインエディタエリア */}
      <div className="flex-1 flex flex-col bg-background">
        {/* ヘッダー（タイトル） */}
        <div className={`${isFullscreen ? 'p-6 pb-3' : 'p-8 pb-4'} border-b border-border/50`}>
          <div className="flex items-center justify-between mb-4">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="タイトルを入力..."
              className={`${isFullscreen ? 'text-3xl' : 'text-4xl'} border-none px-0 shadow-none focus-visible:ring-0 bg-transparent font-bold flex-1`}
              style={{ fontSize: isFullscreen ? '2rem' : '2.5rem', fontWeight: '700', lineHeight: '1.1' }}
            />
            
            {isFullscreen && (
              <div className="flex items-center gap-2 ml-4">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                      <span>保存中</span>
                    </>
                  ) : hasUnsavedChanges ? (
                    <>
                      <AlertCircle className="h-3 w-3 text-orange-500" />
                      <span>未保存</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-3 w-3 text-green-500" />
                      <span>保存済み</span>
                    </>
                  )}
                </div>
                <Button size="sm" variant="outline" onClick={undo} disabled={undoStack.length === 0}>
                  <Undo2 className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={redo} disabled={redoStack.length === 0}>
                  <Redo2 className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={toggleFullscreen}>
                  <Minimize2 className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* タブ切り替え（フルスクリーン時は非表示） */}
        {!isFullscreen && (
          <div className="border-b border-border/50">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'content' | 'files')}>
              <TabsList className="h-10 px-8 bg-transparent">
                <TabsTrigger value="content" className="flex items-center gap-2 text-sm">
                  <Blocks className="h-3 w-3" />
                  統合エディタ
                </TabsTrigger>
                <TabsTrigger value="files" className="flex items-center gap-2 text-sm">
                  <Paperclip className="h-3 w-3" />
                  ファイル管理 ({attachedFiles.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        {/* コンテンツエリア（没入型） */}
        <div className="flex-1 overflow-auto">
          {(isFullscreen || activeTab === 'content') && (
            <div className="max-w-4xl mx-auto">
              <UnifiedWYSIWYGEditor
                initialBlocks={blocks}
                onChange={handleBlocksChange}
                onAddFiles={handleAddFilesToEditor}
                placeholder="統合WYSIWYGエディタでメモを作成しましょう...\n\n空のブロックで / を入力してコマンドメニューを表示\nテキストを選択してAI機能と書式設定を使用\nブロックにホバーして + と ⋮⋮ で操作\nファイルをドラッグ&ドロップで埋め込み\nEnterキーとShift+Enterの改行が完全に保持されます"
                allMemos={allMemos}
                onOpenMemo={onOpenMemo}
                onCreateMemo={handleCreateNewMemo}
              />
            </div>
          )}
          
          {!isFullscreen && activeTab === 'files' && (
            <div className="p-8">
              <div className="max-w-4xl mx-auto">
                <FileUploader
                  attachedFiles={attachedFiles}
                  onFilesAdd={handleFilesAdd}
                  onFileRemove={handleFileRemove}
                />
              </div>
            </div>
          )}
        </div>

        {/* フッター（ミニマル） */}
        {!isFullscreen && (
          <div className="border-t border-border/50 p-4 bg-muted/30">
            <div className="max-w-4xl mx-auto flex justify-between items-center text-xs text-muted-foreground">
              <div className="flex items-center gap-6">
                <span>{title.length > 0 ? title.length : 0} 文字（タイトル）</span>
                <span>{wordCount} 文字（本文）</span>
                <span>{blockCount} ブロック</span>
                <span>{tags.length} タグ</span>
                <span>{attachedFiles.length} ファイル</span>
                <span>履歴: {undoStack.length}件</span>
              </div>
              <div className="flex items-center gap-4">
                {isSaving && (
                  <span className="flex items-center gap-1">
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                    自動保存中
                  </span>
                )}
                <span>最終更新: {memo.updatedAt.toLocaleString('ja-JP')}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 右サイドバー - インスピレーション・パネル（フルスクリーン時は非表示） */}
      {!isFullscreen && (
        <div className="w-80 border-l bg-card/50 backdrop-blur-sm flex flex-col">
          <div className="p-4 border-b">
            <h2 className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-yellow-500" />
              💡 インスピレーション
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              現在の内容と関連性の高いメモ
            </p>
          </div>
          
          <ScrollArea className="flex-1 p-4">
            <InspirationPanel
              currentMemo={memo}
              relatedMemos={relatedMemos}
              onOpenMemo={onOpenMemo || (() => {})}
            />
          </ScrollArea>
        </div>
      )}
    </div>
  );
}