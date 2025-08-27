import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Alert, AlertDescription } from './ui/alert';
import { Plus, FileEdit, Zap, Sparkles, BookOpen, Type, Loader2, AlertCircle } from 'lucide-react';
import { useMemoStore } from '../store/memoStore';

interface MemoCreatorProps {
  onAdd: (title: string, content: string) => Promise<string>;
  onOpenDetailForNew?: (memoId: string) => void;
}

export function MemoCreator({ onAdd, onOpenDetailForNew }: MemoCreatorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const { error: storeError } = useMemoStore();

  const handleSubmit = async (openDetail = false) => {
    if (!title.trim()) return;
    
    setIsCreating(true);
    setLocalError(null);
    
    try {
      const memoId = await onAdd(title.trim(), content.trim());
      
      // 状態をリセット
      setTitle('');
      setContent('');
      setIsExpanded(false);
      
      if (openDetail && onOpenDetailForNew && memoId) {
        setTimeout(() => {
          onOpenDetailForNew(memoId);
        }, 100);
      }
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : 'メモの作成に失敗しました');
    } finally {
      setIsCreating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCancel = () => {
    setTitle('');
    setContent('');
    setIsExpanded(false);
    setLocalError(null);
  };

  const displayError = localError || storeError;

  return (
    <div className="w-full">
      <Card className="w-full shadow-sm border-border/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Plus className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h2 className="font-medium">新しいメモを作成</h2>
                <p className="text-xs text-muted-foreground">
                  アイデアや情報を素早く記録
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled
                className="text-xs whitespace-nowrap opacity-60"
              >
                <Sparkles className="h-3 w-3 mr-1" />
                AI提案（準備中）
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="メモのタイトルを入力..."
              onKeyPress={handleKeyPress}
              onFocus={() => setIsExpanded(true)}
              className="w-full transition-all duration-200 focus:ring-2 focus:ring-primary/20"
              disabled={isCreating}
            />
            
            {isExpanded && (
              <div className="space-y-4 animate-in slide-in-from-top-2 duration-200">
                <div className="relative">
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="メモの内容を入力...（Ctrl+Enter で保存）"
                    rows={4}
                    onKeyPress={handleKeyPress}
                    className="w-full resize-none transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                    disabled={isCreating}
                  />
                  
                  {/* プレーンテキスト編集の説明 */}
                  <div className="absolute bottom-2 right-2 text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded">
                    <Type className="h-3 w-3 inline mr-1" />
                    プレーンテキスト
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground flex items-center gap-3">
                    {title.length > 0 && (
                      <span className="flex items-center gap-1">
                        📝 {title.length} 文字（タイトル）
                      </span>
                    )}
                    {content.length > 0 && (
                      <span className="flex items-center gap-1">
                        📄 {content.length} 文字（本文）
                      </span>
                    )}
                    {title.length === 0 && content.length === 0 && (
                      <span>タイトルを入力してください</span>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCancel}
                      className="text-xs"
                      disabled={isCreating}
                    >
                      キャンセル
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSubmit(true)}
                      disabled={!title.trim() || isCreating}
                      className="flex items-center gap-2 text-xs whitespace-nowrap"
                    >
                      {isCreating ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <BookOpen className="h-3 w-3" />
                      )}
                      統合エディタで作成
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSubmit(false)}
                      disabled={!title.trim() || isCreating}
                      className="text-xs whitespace-nowrap bg-primary hover:bg-primary/90"
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          作成中...
                        </>
                      ) : (
                        '作成 (Ctrl+Enter)'
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
            
            {!isExpanded && title && (
              <div className="flex gap-2 animate-in slide-in-from-top-2 duration-200">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCancel}
                  className="text-xs"
                  disabled={isCreating}
                >
                  キャンセル
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSubmit(true)}
                  disabled={!title.trim() || isCreating}
                  className="flex items-center gap-2 text-xs whitespace-nowrap"
                >
                  {isCreating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <BookOpen className="h-3 w-3" />
                  )}
                  統合エディタで作成
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleSubmit(false)}
                  disabled={!title.trim() || isCreating}
                  className="text-xs whitespace-nowrap bg-primary hover:bg-primary/90"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      作成中...
                    </>
                  ) : (
                    '作成'
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* エラー表示 */}
          {displayError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {displayError}
              </AlertDescription>
            </Alert>
          )}

          {/* ヒント */}
          <div className="text-xs text-muted-foreground pt-2 border-t border-border/50">
            <div className="flex items-center justify-between">
              <span>💡 ヒント: 統合エディタでは見出し、テーブル、数式など高度な編集が可能</span>
              <span className="opacity-60">Ctrl+Enter で素早く作成</span>
            </div>
          </div>

          {/* 機能案内 */}
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
            <div className="text-xs space-y-1">
              <div className="font-medium text-primary mb-2">統合エディタの新機能</div>
              <div className="grid grid-cols-2 gap-1 text-muted-foreground">
                <div>• 15種類のブロックタイプ</div>
                <div>• リアルタイムWYSIWYG編集</div>
                <div>• / でスラッシュコマンド</div>
                <div>• AI機能統合ツールバー</div>
                <div>• ドラッグ&ドロップ並び替え</div>
                <div>• 改行維持とUndo/Redo</div>
                <div>• テーブル・数式・トグル</div>
                <div>• ファイル埋め込み機能</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}