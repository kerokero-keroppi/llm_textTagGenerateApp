import React, { useState } from 'react';
import { Memo } from '../types/memo';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { 
  Calendar, 
  FileText, 
  MoreVertical, 
  Edit3, 
  Trash2, 
  Tag, 
  Paperclip,
  Eye,
  EyeOff,
  Save,
  X,
  File,
  Brain,
  CheckCircle,
  AlertCircle,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

interface MemoCardProps {
  memo: Memo;
  onUpdate: (id: string, updates: Partial<Memo>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenDetail: (id: string) => void;
  isSelected?: boolean;
  onSelect?: (id: string, checked: boolean) => void;
  showCheckbox?: boolean;
}

export function MemoCard({
  memo,
  onUpdate,
  onDelete,
  onOpenDetail,
  isSelected = false,
  onSelect,
  showCheckbox = false
}: MemoCardProps) {
  const [isQuickEditing, setIsQuickEditing] = useState(false);
  const [quickEditValue, setQuickEditValue] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // プレビューテキストの生成
  const generatePreviewText = (content: string, maxLength: number = 120): string => {
    if (!content) return '';
    
    // 改行や余分な空白を整理
    const cleanedContent = content
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
      
    if (cleanedContent.length <= maxLength) {
      return cleanedContent;
    }
    
    return cleanedContent.substring(0, maxLength) + '...';
  };

  const previewText = generatePreviewText(memo.extractedContent, 120);
  const shortPreviewText = generatePreviewText(memo.extractedContent, 80);

  const handleQuickEditStart = () => {
    setQuickEditValue(memo.extractedContent);
    setIsQuickEditing(true);
  };

  const handleQuickEditSave = async () => {
    try {
      await onUpdate(memo.id, {
        extractedContent: quickEditValue,
        updatedAt: new Date()
      });
      setIsQuickEditing(false);
    } catch (error) {
      console.error('更新エラー:', error);
    }
  };

  const handleQuickEditCancel = () => {
    setIsQuickEditing(false);
    setQuickEditValue('');
  };

  const handleSelect = (checked: boolean | 'indeterminate') => {
    if (typeof checked === 'boolean') {
      onSelect?.(memo.id, checked);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      setIsDeleting(true);
      await onDelete(memo.id);
      setShowDeleteDialog(false);
    } catch (error) {
      console.error('削除エラー:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const getFileTypeIcon = (fileType: string) => {
    switch (fileType) {
      case 'pdf': return <File className="h-3 w-3 text-red-500" />;
      case 'docx': return <FileText className="h-3 w-3 text-blue-500" />;
      case 'md': return <FileText className="h-3 w-3 text-green-500" />;
      case 'txt': return <FileText className="h-3 w-3 text-gray-500" />;
      default: return <File className="h-3 w-3 text-gray-400" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-3 w-3 text-green-600" />;
      case 'processing': return <Loader2 className="h-3 w-3 animate-spin text-blue-600" />;
      case 'error': return <AlertCircle className="h-3 w-3 text-red-600" />;
      case 'pending': return <AlertCircle className="h-3 w-3 text-gray-600" />;
      default: return null;
    }
  };

  return (
    <>
      <Card className="group hover:shadow-md transition-shadow duration-200">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {showCheckbox && (
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={handleSelect}
                  className="mt-1"
                />
              )}
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {getFileTypeIcon(memo.fileType)}
                  <h3 className="font-medium text-foreground truncate">
                    {memo.title}
                  </h3>
                  {memo.aiGenerated && (
                    <Badge variant="outline" className="text-xs">
                      <Brain className="h-2 w-2 mr-1" />
                      AI
                    </Badge>
                  )}
                </div>
                
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <Calendar className="h-3 w-3" />
                  <span>{memo.updatedAt.toLocaleDateString('ja-JP')}</span>
                  
                  {getStatusIcon(memo.processingStatus)}
                  <span>
                    {memo.processingStatus === 'completed' && '処理完了'}
                    {memo.processingStatus === 'processing' && '処理中'}
                    {memo.processingStatus === 'error' && 'エラー'}
                    {memo.processingStatus === 'pending' && '待機中'}
                  </span>
                  
                  {memo.attachedFiles.length > 0 && (
                    <>
                      <Paperclip className="h-3 w-3" />
                      <span>{memo.attachedFiles.length}ファイル</span>
                    </>
                  )}
                </div>
                
                {memo.originalFileName && (
                  <div className="text-xs text-muted-foreground truncate">
                    元ファイル: {memo.originalFileName}
                  </div>
                )}
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreVertical className="h-4 w-4" />
                  <span className="sr-only">メニューを開く</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onOpenDetail(memo.id)}>
                  <Edit3 className="h-4 w-4 mr-2" />
                  詳細を見る
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleQuickEditStart}>
                  <FileText className="h-4 w-4 mr-2" />
                  クイック編集
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleDeleteClick}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  削除
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {/* クイック編集モード */}
          {isQuickEditing ? (
            <div className="space-y-3">
              <Textarea
                value={quickEditValue}
                onChange={(e) => setQuickEditValue(e.target.value)}
                className="min-h-[80px] resize-none text-sm"
                placeholder="ファイル内容を編集..."
              />
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  💡 タグ編集や詳細設定は「詳細を見る」から行えます
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleQuickEditCancel}
                  >
                    <X className="h-3 w-3 mr-1" />
                    キャンセル
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleQuickEditSave}
                  >
                    <Save className="h-3 w-3 mr-1" />
                    保存
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* プレビューコンテンツ */}
              <div className="text-sm text-muted-foreground">
                {showMore ? (
                  <div className="whitespace-pre-wrap">{previewText}</div>
                ) : (
                  <div className="line-clamp-3">{shortPreviewText}</div>
                )}
              </div>

              {/* 展開/折りたたみボタン */}
              {previewText.length > shortPreviewText.length && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowMore(!showMore)}
                  className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  {showMore ? (
                    <>
                      <EyeOff className="h-3 w-3 mr-1" />
                      簡潔表示
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3 mr-1" />
                      すべて表示
                    </>
                  )}
                </Button>
              )}

              {/* タグ */}
              {memo.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {memo.tags.slice(0, 3).map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="text-xs"
                    >
                      {tag}
                    </Badge>
                  ))}
                  {memo.tags.length > 3 && (
                    <Badge variant="secondary" className="text-xs">
                      +{memo.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}

              {/* アクションボタン */}
              <div className="flex items-center justify-between pt-2 border-t border-border/50">
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    {memo.extractedContent.length} 文字
                  </span>
                  {memo.tags.length > 0 && (
                    <span className="flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      {memo.tags.length} タグ
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    {getFileTypeIcon(memo.fileType)}
                    {memo.fileType.toUpperCase()}
                  </span>
                </div>

                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleQuickEditStart}
                    className="h-7 px-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    編集
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => onOpenDetail(memo.id)}
                    className="h-7 px-3 text-xs"
                  >
                    詳細を開く
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 削除確認ダイアログ */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              ファイルを削除しますか？
            </AlertDialogTitle>
            <AlertDialogDescription>
              「{memo.title}」を完全に削除します。この操作は取り消すことができません。
              {memo.tags.length > 0 && (
                <div className="mt-2">
                  <span className="text-sm font-medium">関連タグ: </span>
                  <span className="text-sm">{memo.tags.join(', ')}</span>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              キャンセル
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  削除中...
                </>
              ) : (
                <>
                  <Trash2 className="h-3 w-3 mr-2" />
                  削除する
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}