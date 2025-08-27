import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card, CardContent, CardHeader } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { 
  FileText, 
  Tags, 
  Calendar, 
  Edit2, 
  Save, 
  X, 
  Plus,
  Sparkles,
  Eye,
  Brain,
  File,
  CheckCircle,
  AlertCircle,
  Loader2,
  Search,
  ChevronDown,
  Target,
  Zap
} from 'lucide-react';
import { Memo } from '../types/memo';
import { getSuggestedTags, getKnowledgeBase } from '../api/fileAnalysisApi';
import { searchInText, splitTextWithHighlights } from '../utils/searchUtils';

interface MemoDetailModalProps {
  memo: Memo | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Memo>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function MemoDetailModal({ memo, isOpen, onClose, onUpdate, onDelete }: MemoDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedTags, setEditedTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState('content');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // タグ提案の状態
  const [suggestedTags, setSuggestedTags] = useState<{ tag: string; similarity: number }[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    if (memo) {
      setEditedTitle(memo.title);
      setEditedTags([...memo.tags]);
      setNewTag('');
      setIsEditing(false);
      setActiveTab('content');
      setSearchQuery('');
      setSuggestedTags([]);
    }
  }, [memo]);

  // タグ提案を取得
  useEffect(() => {
    if (isEditing && memo?.documentVector) {
      setLoadingSuggestions(true);
      try {
        const knowledgeBase = getKnowledgeBase();
        const suggestions = getSuggestedTags(memo.documentVector, knowledgeBase, 0.3);
        setSuggestedTags(suggestions);
      } catch (error) {
        console.error('タグ提案取得エラー:', error);
        setSuggestedTags([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }
  }, [isEditing, memo?.documentVector]);

  // 検索結果をメモ化
  const searchResult = useMemo(() => {
    if (!memo || !searchQuery.trim()) {
      return null;
    }
    return searchInText(memo.extractedContent, searchQuery);
  }, [memo?.extractedContent, searchQuery]);

  // ハイライト付きテキストパーツをメモ化
  const highlightedTextParts = useMemo(() => {
    if (!memo || !searchResult || searchResult.highlights.length === 0) {
      return [{ text: memo?.extractedContent || '', isHighlight: false, key: '0' }];
    }
    return splitTextWithHighlights(memo.extractedContent, searchResult.highlights);
  }, [memo?.extractedContent, searchResult]);

  if (!memo) {
    return null;
  }

  const handleSave = async () => {
    if (!memo) return;
    
    try {
      setIsUpdating(true);
      await onUpdate(memo.id, {
        title: editedTitle,
        tags: editedTags
      });
      setIsEditing(false);
    } catch (error) {
      console.error('更新エラー:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancel = () => {
    setEditedTitle(memo.title);
    setEditedTags([...memo.tags]);
    setNewTag('');
    setIsEditing(false);
  };

  const handleAddTag = (tag: string) => {
    if (tag.trim() && !editedTags.includes(tag.trim())) {
      setEditedTags([...editedTags, tag.trim()]);
      setNewTag('');
      setShowSuggestions(false);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setEditedTags(editedTags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag(newTag);
    }
  };

  const getFileTypeIcon = (fileType: string) => {
    switch (fileType) {
      case 'pdf': return <File className="h-4 w-4 text-red-500" />;
      case 'docx': return <FileText className="h-4 w-4 text-blue-500" />;
      case 'md': return <FileText className="h-4 w-4 text-green-500" />;
      case 'txt': return <FileText className="h-4 w-4 text-gray-500" />;
      default: return <File className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'processing': return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />;
      case 'error': return <AlertCircle className="h-4 w-4 text-red-600" />;
      case 'pending': return <AlertCircle className="h-4 w-4 text-gray-600" />;
      default: return null;
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 未追加の提案タグをフィルタリング
  const availableSuggestions = suggestedTags.filter(
    suggestion => !editedTags.includes(suggestion.tag)
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-2">
                  <Input
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="text-lg font-medium"
                    placeholder="ファイルタイトルを入力..."
                  />
                </div>
              ) : (
                <div>
                  <DialogTitle className="text-xl flex items-center gap-2">
                    {getFileTypeIcon(memo.fileType)}
                    {memo.title}
                  </DialogTitle>
                  <DialogDescription className="mt-1">
                    {memo.originalFileName}
                  </DialogDescription>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-2 ml-4">
              {isEditing ? (
                <>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={isUpdating}
                    className="flex items-center gap-1"
                  >
                    {isUpdating ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    保存
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={isUpdating}
                  >
                    <X className="h-3 w-3" />
                    キャンセル
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1"
                >
                  <Edit2 className="h-3 w-3" />
                  編集
                </Button>
              )}
            </div>
          </div>

          {/* ステータス表示 */}
          <div className="flex items-center gap-2 mt-3">
            <div className="flex items-center gap-1">
              {getStatusIcon(memo.processingStatus)}
              <span className="text-sm">
                {memo.processingStatus === 'completed' && '処理完了'}
                {memo.processingStatus === 'processing' && '処理中...'}
                {memo.processingStatus === 'error' && 'エラー'}
                {memo.processingStatus === 'pending' && '待機中'}
              </span>
            </div>
            
            {memo.aiGenerated && (
              <Badge variant="outline" className="text-xs">
                <Brain className="h-3 w-3 mr-1" />
                AI分析済み
              </Badge>
            )}
            
            <Badge variant="secondary" className="text-xs">
              {memo.fileType.toUpperCase()}
            </Badge>

            {memo.documentVector && (
              <Badge variant="outline" className="text-xs">
                <Target className="h-3 w-3 mr-1" />
                ベクトル解析済み
              </Badge>
            )}
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="content" className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              内容を見る
              {searchResult && searchResult.matchCount > 0 && (
                <Badge variant="secondary" className="text-xs ml-1">
                  {searchResult.matchCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="tags" className="flex items-center gap-1">
              <Tags className="h-3 w-3" />
              タグ管理
              {availableSuggestions.length > 0 && (
                <Badge variant="outline" className="text-xs ml-1">
                  <Sparkles className="h-2 w-2 mr-1" />
                  {availableSuggestions.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="info" className="flex items-center gap-1">
              <FileText className="h-3 w-3" />
              ファイル情報
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content" className="flex-1 overflow-hidden">
            <Card className="h-full overflow-hidden">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    ファイル内容
                  </h3>
                  <div className="flex items-center gap-2">
                    {searchResult && searchResult.matchCount > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {searchResult.matchCount} 件マッチ
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {memo.extractedContent.length.toLocaleString()} 文字
                    </Badge>
                  </div>
                </div>
                
                {/* 検索ボックス */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="ファイル内容を検索..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                  {searchQuery && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSearchQuery('')}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="h-full overflow-hidden p-0">
                <ScrollArea className="h-[400px] px-6 pb-6">
                  {memo.extractedContent ? (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {highlightedTextParts.map((part) => (
                        <span
                          key={part.key}
                          className={
                            part.isHighlight
                              ? 'bg-yellow-200 dark:bg-yellow-800 rounded px-1'
                              : ''
                          }
                        >
                          {part.text}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-12">
                      <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>ファイル内容が抽出されていません</p>
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tags" className="flex-1 overflow-hidden">
            <Card className="h-full">
              <CardHeader>
                <h3 className="flex items-center gap-2">
                  <Tags className="h-4 w-4" />
                  タグ管理
                </h3>
                {memo.aiGenerated && (
                  <Alert>
                    <Sparkles className="h-4 w-4" />
                    <AlertDescription>
                      このタグはAIによって自動生成されました。手動で編集することができます。
                    </AlertDescription>
                  </Alert>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {/* タグ表示・編集エリア */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium">
                      現在のタグ ({editedTags.length})
                    </label>
                    {isEditing && (
                      <Badge variant="outline" className="text-xs">
                        編集中
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap gap-2 min-h-[2.5rem] p-3 border rounded-md bg-muted/30">
                    {editedTags.length > 0 ? (
                      editedTags.map((tag, index) => (
                        <Badge 
                          key={index} 
                          variant="default" 
                          className="flex items-center gap-1"
                        >
                          {tag}
                          {isEditing && (
                            <button
                              onClick={() => handleRemoveTag(tag)}
                              className="ml-1 hover:bg-primary-foreground/20 rounded-full p-0.5"
                              type="button"
                            >
                              <X className="h-2 w-2" />
                            </button>
                          )}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        タグが設定されていません
                      </span>
                    )}
                  </div>
                </div>

                {/* 新しいタグ追加 */}
                {isEditing && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      新しいタグを追加
                    </label>
                    <div className="flex gap-2">
                      <Input
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="タグ名を入力してEnterキー"
                        className="flex-1"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleAddTag(newTag)}
                        disabled={!newTag.trim() || editedTags.includes(newTag.trim())}
                        className="flex items-center gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        追加
                      </Button>
                    </div>
                    {newTag.trim() && editedTags.includes(newTag.trim()) && (
                      <p className="text-xs text-muted-foreground">
                        このタグは既に追加されています
                      </p>
                    )}
                  </div>
                )}

                {/* AI タグ提案 */}
                {isEditing && memo.documentVector && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium flex items-center gap-1">
                        <Zap className="h-3 w-3 text-yellow-500" />
                        AI おすすめタグ
                      </label>
                      {loadingSuggestions && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                    </div>
                    
                    {availableSuggestions.length > 0 ? (
                      <div className="flex flex-wrap gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md">
                        {availableSuggestions.slice(0, 8).map((suggestion, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="cursor-pointer hover:bg-primary hover:text-primary-foreground flex items-center gap-1"
                            onClick={() => handleAddTag(suggestion.tag)}
                          >
                            <Target className="h-2 w-2" />
                            {suggestion.tag}
                            <span className="text-xs opacity-70">
                              {Math.round(suggestion.similarity * 100)}%
                            </span>
                          </Badge>
                        ))}
                      </div>
                    ) : !loadingSuggestions && (
                      <p className="text-xs text-muted-foreground">
                        類似度の高いタグが見つかりませんでした
                      </p>
                    )}
                  </div>
                )}

                {/* タグ候補説明 */}
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    💡 タグは検索やフィルタリング、グルーピングに使用されます。
                    AIおすすめタグは文書内容との類似度に基づいて提案されています。
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="info" className="flex-1 overflow-hidden">
            <Card className="h-full">
              <CardHeader>
                <h3 className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  ファイル情報
                </h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      元ファイル名
                    </label>
                    <p className="text-sm mt-1 break-all">
                      {memo.originalFileName || 'N/A'}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      ファイルタイプ
                    </label>
                    <p className="text-sm mt-1 flex items-center gap-1">
                      {getFileTypeIcon(memo.fileType)}
                      {memo.fileType.toUpperCase()}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      作成日時
                    </label>
                    <p className="text-sm mt-1 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(memo.createdAt)}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      更新日時
                    </label>
                    <p className="text-sm mt-1 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(memo.updatedAt)}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      文字数
                    </label>
                    <p className="text-sm mt-1">
                      {memo.extractedContent.length.toLocaleString()} 文字
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">
                      処理ステータス
                    </label>
                    <div className="flex items-center gap-1 mt-1">
                      {getStatusIcon(memo.processingStatus)}
                      <span className="text-sm">
                        {memo.processingStatus === 'completed' && '処理完了'}
                        {memo.processingStatus === 'processing' && '処理中'}
                        {memo.processingStatus === 'error' && 'エラー'}  
                        {memo.processingStatus === 'pending' && '待機中'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ベクトル情報 */}
                {memo.documentVector && (
                  <div className="pt-4 border-t">
                    <label className="text-sm font-medium text-muted-foreground">
                      ベクトル解析情報
                    </label>
                    <div className="mt-2 p-3 bg-muted/30 rounded-md">
                      <div className="flex items-center gap-2 text-sm">
                        <Target className="h-4 w-4 text-primary" />
                        <span>
                          ベクトル次元: {memo.documentVector.length}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        このベクトルは文書の意味的表現として使用され、類似度計算やグルーピングに活用されます。
                      </p>
                    </div>
                  </div>
                )}

                {memo.attachedFiles.length > 0 && (
                  <div className="pt-4 border-t">
                    <label className="text-sm font-medium text-muted-foreground">
                      添付ファイル ({memo.attachedFiles.length})
                    </label>
                    <div className="mt-2 space-y-2">
                      {memo.attachedFiles.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-2 bg-muted/30 rounded"
                        >
                          <div className="flex items-center gap-2">
                            <File className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm truncate">
                              {file.name}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatFileSize(file.size)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}