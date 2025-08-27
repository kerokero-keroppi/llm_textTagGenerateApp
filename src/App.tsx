import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useMemoStore } from "../store/memoStore";
import { FileUploadMemoCreator } from "../components/FileUploadMemoCreator";
import { SearchAndFilter } from "../components/SearchAndFilter";
import { MemoGroupView } from "../components/MemoGroupView";
import { MemoListView } from "../components/MemoListView";
import { GraphView } from "../components/GraphView";
import { KnowledgeSummaryModal } from "../components/KnowledgeSummaryModal";
import { MemoDetailModal } from "../components/MemoDetailModal";
import { Button } from "../components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Slider } from "../components/ui/slider";
import { Label } from "../components/ui/label";
import { Checkbox } from "../components/ui/checkbox";
import { Alert, AlertDescription } from "../components/ui/alert";
import {
  FileText,
  Tags,
  Search,
  Group,
  Brain,
  Upload,
  Settings,
  Sliders,
  Network,
  BookOpen,
  ChevronRight,
  Loader2,
  AlertCircle,
  File,
  BarChart3,
  Zap,
  Target,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Memo, MemoGroup } from "../types/memo";
import { vectorSimilarityToScore } from "../utils/vectorUtils";

export default function App() {
  const store = useMemoStore();
  const {
    memos,
    currentMemo,
    isLoading,
    error,
    fetchMemos,
    selectMemo,
    createMemoFromFile,
    createMemo,
    updateMemo,
    deleteMemo,
    addFileToMemo,
    removeFileFromMemo,
    clearError,
    clearCurrentMemo,
  } = store;

  // ローカル状態
  const [viewMode, setViewMode] = useState<"list" | "groups" | "graph">("list");
  const [selectedMemoIds, setSelectedMemoIds] = useState<string[]>([]);
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [selectedGraphMemoId, setSelectedGraphMemoId] = useState<string | null>(
    null
  );
  const [detailMemo, setDetailMemo] = useState<Memo | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // フィルター状態
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.6);
  const [processingStatusFilter, setProcessingStatusFilter] = useState<
    string[]
  >(["completed"]);
  const [useVectorSimilarity, setUseVectorSimilarity] = useState(true);

  // 派生状態を useMemo で計算
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    memos.forEach((memo) => {
      memo.tags.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [memos]);

  const memosCount = useMemo(() => memos.length, [memos]);

  const totalFileCount = useMemo(() => {
    return memos.reduce((total, memo) => total + memo.attachedFiles.length, 0);
  }, [memos]);

  const totalCharacterCount = useMemo(() => {
    return memos.reduce(
      (total, memo) => total + memo.extractedContent.length,
      0
    );
  }, [memos]);

  const aiGeneratedCount = useMemo(() => {
    return memos.filter((memo) => memo.aiGenerated).length;
  }, [memos]);

  const processingCount = useMemo(() => {
    return memos.filter((memo) => memo.processingStatus !== "completed").length;
  }, [memos]);

  const vectorEnabledCount = useMemo(() => {
    return memos.filter(
      (memo) => memo.documentVector && memo.documentVector.length > 0
    ).length;
  }, [memos]);

  // フィルタリングされたメモを計算
  const filteredMemos = useMemo(() => {
    return memos.filter((memo) => {
      const matchesQuery =
        searchQuery === "" ||
        memo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        memo.extractedContent.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTags =
        selectedTags.length === 0 ||
        selectedTags.every((tag) => memo.tags.includes(tag));

      const matchesStatus =
        processingStatusFilter.length === 0 ||
        processingStatusFilter.includes(memo.processingStatus);

      return matchesQuery && matchesTags && matchesStatus;
    });
  }, [memos, searchQuery, selectedTags, processingStatusFilter]);

  // メモグループを計算（ベクトル類似度対応）
  const memoGroups = useMemo(() => {
    const groups: MemoGroup[] = [];
    const processedMemos = new Set<string>();

    filteredMemos.forEach((memo) => {
      if (processedMemos.has(memo.id)) return;

      const similarMemos = [memo];
      processedMemos.add(memo.id);
      let totalSimilarity = 1.0;
      let totalVectorSimilarity = 1.0;
      let similarityCount = 1;

      // 他のメモとの類似度を計算
      filteredMemos.forEach((otherMemo) => {
        if (otherMemo.id !== memo.id && !processedMemos.has(otherMemo.id)) {
          let similarity = 0;
          let vectorSimilarity = 0;

          // ベクトル類似度を使用する場合
          if (
            useVectorSimilarity &&
            memo.documentVector &&
            otherMemo.documentVector
          ) {
            try {
              vectorSimilarity = vectorSimilarityToScore(
                memo.documentVector,
                otherMemo.documentVector
              );
              similarity = vectorSimilarity;
            } catch (error) {
              console.warn("ベクトル類似度計算エラー:", error);
              vectorSimilarity = 0;
            }
          }

          // フォールバック：タグベースの類似度
          if (similarity === 0) {
            const commonTags = memo.tags.filter((tag) =>
              otherMemo.tags.includes(tag)
            );
            const totalTags = new Set([...memo.tags, ...otherMemo.tags]).size;
            similarity = totalTags > 0 ? commonTags.length / totalTags : 0;
          }

          // 同じファイルタイプならボーナス
          if (
            memo.fileType === otherMemo.fileType &&
            memo.fileType !== "unknown"
          ) {
            similarity += 0.1;
          }

          if (similarity >= similarityThreshold) {
            similarMemos.push(otherMemo);
            processedMemos.add(otherMemo.id);
            totalSimilarity += similarity;
            totalVectorSimilarity += vectorSimilarity;
            similarityCount++;
          }
        }
      });

      // グループの共通タグを計算
      const allGroupTags = similarMemos.flatMap((m) => m.tags);
      const tagCounts = allGroupTags.reduce((acc, tag) => {
        acc[tag] = (acc[tag] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const commonTags = Object.entries(tagCounts)
        .filter(([, count]) => count >= Math.min(2, similarMemos.length))
        .map(([tag]) => tag)
        .sort();

      const averageSimilarity = totalSimilarity / similarityCount;
      const averageVectorSimilarity = totalVectorSimilarity / similarityCount;

      groups.push({
        id: `group-${memo.id}`,
        representative: memo,
        memos: similarMemos,
        averageSimilarity,
        tags: commonTags,
        vectorSimilarity: averageVectorSimilarity,
      });
    });

    return groups;
  }, [filteredMemos, similarityThreshold, useVectorSimilarity]);

  const selectedMemos = useMemo(() => {
    return filteredMemos.filter((memo) => selectedMemoIds.includes(memo.id));
  }, [filteredMemos, selectedMemoIds]);

  // 初期データフェッチ
  useEffect(() => {
    if (memos.length === 0 && !isLoading) {
      fetchMemos();
    }
  }, []);

  // エラーの自動クリア
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        clearError();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // イベントハンドラー
  const handleFileUpload = useCallback(
    async (file: File) => {
      try {
        await createMemoFromFile(file);
      } catch (error) {
        // エラーはstore内で処理される
      }
    },
    [createMemoFromFile]
  );

  const handleMemoSelect = useCallback((memoId: string, checked: boolean) => {
    setSelectedMemoIds((prev) =>
      checked ? [...prev, memoId] : prev.filter((id) => id !== memoId)
    );
  }, []);

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedMemoIds(checked ? filteredMemos.map((memo) => memo.id) : []);
    },
    [filteredMemos]
  );

  const handleGenerateSummary = useCallback(() => {
    if (selectedMemos.length > 0) {
      setIsSummaryModalOpen(true);
    }
  }, [selectedMemos.length]);

  const handleSaveAsMemo = useCallback(
    async (title: string, content: string) => {
      try {
        await createMemo(title, content);
        setSelectedMemoIds([]);
        setIsSummaryModalOpen(false);
      } catch (error) {
        // エラーは store で管理
      }
    },
    [createMemo]
  );

  const handleGraphMemoSelect = useCallback((memoId: string) => {
    setSelectedGraphMemoId(memoId);
  }, []);

  const handleTagToggle = useCallback((tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }, []);

  const handleStatusFilterToggle = useCallback((status: string) => {
    setProcessingStatusFilter((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
  }, []);

  // メモ詳細表示のハンドラー
  const handleOpenDetail = useCallback(
    async (memoId: string) => {
      try {
        const memo = memos.find((m) => m.id === memoId);
        if (memo) {
          setDetailMemo(memo);
          setIsDetailModalOpen(true);
        }
      } catch (error) {
        console.error("メモ詳細取得エラー:", error);
      }
    },
    [memos]
  );

  const handleCloseDetail = useCallback(() => {
    setIsDetailModalOpen(false);
    setDetailMemo(null);
  }, []);

  const handleUpdateMemo = useCallback(
    async (id: string, updates: Partial<Memo>) => {
      try {
        await updateMemo(id, updates);
        // 詳細モーダル内のメモ情報も更新
        if (detailMemo && detailMemo.id === id) {
          const updatedMemo = memos.find((m) => m.id === id);
          if (updatedMemo) {
            setDetailMemo(updatedMemo);
          }
        }
      } catch (error) {
        throw error;
      }
    },
    [updateMemo, detailMemo, memos]
  );

  const handleDeleteMemo = useCallback(
    async (id: string) => {
      try {
        await deleteMemo(id);
        // 削除されたメモの詳細モーダルを閉じる
        if (detailMemo && detailMemo.id === id) {
          handleCloseDetail();
        }
        // 選択リストからも削除
        setSelectedMemoIds((prev) => prev.filter((memoId) => memoId !== id));
      } catch (error) {
        throw error;
      }
    },
    [deleteMemo, detailMemo, handleCloseDetail]
  );

  // 一括削除のハンドラー
  const handleBulkDeleteClick = useCallback(() => {
    if (selectedMemoIds.length > 0) {
      setShowBulkDeleteDialog(true);
    }
  }, [selectedMemoIds.length]);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      setIsBulkDeleting(true);

      // 選択されたメモを順次削除
      for (const memoId of selectedMemoIds) {
        await deleteMemo(memoId);
      }

      // 削除完了後にクリーンアップ
      setSelectedMemoIds([]);
      setShowBulkDeleteDialog(false);

      // 詳細モーダルが開いている削除対象のメモがある場合は閉じる
      if (detailMemo && selectedMemoIds.includes(detailMemo.id)) {
        handleCloseDetail();
      }
    } catch (error) {
      console.error("一括削除エラー:", error);
    } finally {
      setIsBulkDeleting(false);
    }
  }, [selectedMemoIds, deleteMemo, detailMemo, handleCloseDetail]);

  // ローディング中の表示
  if (isLoading && memos.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">メモを読み込んでいます...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ヘッダー */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Brain className="h-6 w-6 text-primary" />
                <h1 className="text-2xl">AI ファイル分析メモ</h1>
              </div>
              <Badge variant="outline" className="text-xs">
                Vector Enhanced
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                <File className="h-3 w-3 mr-1" />
                {memosCount} ファイル
              </Badge>
              <Badge variant="secondary">
                <Tags className="h-3 w-3 mr-1" />
                {allTags.length} タグ
              </Badge>
              <Badge variant="secondary">
                <Target className="h-3 w-3 mr-1" />
                {vectorEnabledCount} ベクトル
              </Badge>
              <Badge variant="secondary">
                <BarChart3 className="h-3 w-3 mr-1" />
                {aiGeneratedCount} AI分析済み
              </Badge>
              {processingCount > 0 && (
                <Badge variant="outline" className="animate-pulse">
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  {processingCount} 処理中
                </Badge>
              )}
              {selectedMemoIds.length > 0 && (
                <Badge variant="outline" className="bg-primary/10 text-primary">
                  {selectedMemoIds.length} 選択中
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* エラー表示 */}
      {error && (
        <div className="container mx-auto px-4 pt-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className="container mx-auto px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-4">
          {/* サイドバー */}
          <div className="lg:col-span-1 space-y-6">
            {/* 検索・フィルター */}
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  検索・フィルター
                </h2>
              </CardHeader>
              <CardContent>
                <SearchAndFilter
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  allTags={allTags}
                  selectedTags={selectedTags}
                  onToggleTag={handleTagToggle}
                />

                {/* 処理ステータスフィルター */}
                <div className="mt-4 space-y-2">
                  <Label className="text-sm">処理ステータス</Label>
                  <div className="space-y-2">
                    {[
                      {
                        status: "completed",
                        label: "完了",
                        color: "text-green-600",
                      },
                      {
                        status: "processing",
                        label: "処理中",
                        color: "text-blue-600",
                      },
                      {
                        status: "error",
                        label: "エラー",
                        color: "text-red-600",
                      },
                      {
                        status: "pending",
                        label: "待機中",
                        color: "text-gray-600",
                      },
                    ].map(({ status, label, color }) => (
                      <div key={status} className="flex items-center space-x-2">
                        <Checkbox
                          id={`status-${status}`}
                          checked={processingStatusFilter.includes(status)}
                          onCheckedChange={() =>
                            handleStatusFilterToggle(status)
                          }
                        />
                        <Label
                          htmlFor={`status-${status}`}
                          className={`text-sm ${color}`}
                        >
                          {label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 表示モード切替 */}
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2">
                  <Group className="h-4 w-4" />
                  表示モード
                </h2>
              </CardHeader>
              <CardContent>
                <Tabs
                  value={viewMode}
                  onValueChange={(value) =>
                    setViewMode(value as "list" | "groups" | "graph")
                  }
                >
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="list" className="text-xs">
                      <FileText className="h-3 w-3 mr-1" />
                      リスト
                    </TabsTrigger>
                    <TabsTrigger value="groups" className="text-xs">
                      <Group className="h-3 w-3 mr-1" />
                      グループ
                    </TabsTrigger>
                    <TabsTrigger value="graph" className="text-xs">
                      <Network className="h-3 w-3 mr-1" />
                      グラフ
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardContent>
            </Card>

            {/* グルーピング設定 */}
            {(viewMode === "groups" || viewMode === "graph") && (
              <Card>
                <CardHeader>
                  <h2 className="flex items-center gap-2">
                    <Sliders className="h-4 w-4" />
                    グルーピング設定
                  </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* ベクトル類似度の使用切替 */}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="use-vector"
                      checked={useVectorSimilarity}
                      onCheckedChange={setUseVectorSimilarity}
                    />
                    <Label
                      htmlFor="use-vector"
                      className="text-sm flex items-center gap-1"
                    >
                      <Target className="h-3 w-3" />
                      ベクトル類似度を使用
                    </Label>
                  </div>
                  {useVectorSimilarity && (
                    <p className="text-xs text-muted-foreground">
                      文書の意味的類似性に基づいてより精密なグルーピングを行います
                    </p>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm">類似度閾値</Label>
                      <span className="text-xs text-muted-foreground">
                        {Math.round(similarityThreshold * 100)}%
                      </span>
                    </div>
                    <Slider
                      value={[similarityThreshold]}
                      onValueChange={([value]) => setSimilarityThreshold(value)}
                      min={0.1}
                      max={0.9}
                      step={0.1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>緩い</span>
                      <span>厳密</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 一括操作 */}
            {viewMode === "list" && (
              <Card>
                <CardHeader>
                  <h2 className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    一括操作
                  </h2>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="select-all"
                      checked={
                        selectedMemoIds.length === filteredMemos.length &&
                        filteredMemos.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                    />
                    <Label htmlFor="select-all" className="text-sm">
                      すべて選択 ({selectedMemoIds.length}/
                      {filteredMemos.length})
                    </Label>
                  </div>

                  {selectedMemoIds.length > 0 && (
                    <div className="space-y-2">
                      {selectedMemoIds.length >= 2 && (
                        <Button
                          size="sm"
                          onClick={handleGenerateSummary}
                          className="w-full flex items-center gap-2"
                        >
                          <Brain className="h-3 w-3" />
                          📝 要約を生成 ({selectedMemoIds.length}件)
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={handleBulkDeleteClick}
                        className="w-full flex items-center gap-2"
                      >
                        <Trash2 className="h-3 w-3" />
                        🗑️ 選択したファイルを削除 ({selectedMemoIds.length}件)
                      </Button>

                      {selectedMemoIds.length >= 2 ? (
                        <p className="text-xs text-muted-foreground">
                          複数選択で要約生成と一括削除が可能です
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          2件以上選択すると要約を生成できます
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* 統計情報 */}
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  統計情報
                </h2>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>総ファイル数:</span>
                  <span>{memosCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>AI分析済み:</span>
                  <span className="text-green-600">{aiGeneratedCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>ベクトル解析済み:</span>
                  <span className="text-blue-600">{vectorEnabledCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>処理中:</span>
                  <span className="text-blue-600">{processingCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>総タグ数:</span>
                  <span>{allTags.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>グループ数:</span>
                  <span>
                    {memoGroups.filter((g) => g.memos.length > 1).length}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>総文字数:</span>
                  <span>{totalCharacterCount.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            {/* 対応ファイル形式 */}
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <h2 className="flex items-center gap-2 text-primary">
                  <Upload className="h-4 w-4" />
                  対応ファイル形式
                </h2>
              </CardHeader>
              <CardContent className="text-xs space-y-2">
                <div className="flex items-center gap-1 text-green-600">
                  ✅ .txt (プレーンテキスト)
                </div>
                <div className="flex items-center gap-1 text-green-600">
                  ✅ .md (Markdown)
                </div>
                <div className="flex items-center gap-1 text-green-600">
                  ✅ .docx (Microsoft Word)
                </div>
                <div className="flex items-center gap-1 text-green-600">
                  ✅ .pdf (PDF文書)
                </div>
                <div className="text-muted-foreground mt-2">
                  最大ファイルサイズ: 10MB
                </div>
              </CardContent>
            </Card>
          </div>

          {/* メインコンテンツ */}
          <div className="lg:col-span-3 space-y-6">
            {/* ファイルアップロード */}
            <FileUploadMemoCreator
              onFileUpload={handleFileUpload}
              isLoading={isLoading}
            />

            {/* 要約生成ボタン（選択されたメモがある場合） */}
            {viewMode === "list" && selectedMemoIds.length >= 2 && (
              <div className="flex justify-center">
                <Button
                  onClick={handleGenerateSummary}
                  className="flex items-center gap-2"
                >
                  <Brain className="h-4 w-4" />
                  📝 選択したファイルから要約を生成 ({selectedMemoIds.length}件)
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}

            {/* メモ表示エリア */}
            <div>
              {viewMode === "graph" ? (
                <GraphView
                  memos={filteredMemos}
                  selectedMemoId={selectedGraphMemoId}
                  onSelectMemo={handleGraphMemoSelect}
                  onOpenMemo={handleOpenDetail}
                  similarityThreshold={similarityThreshold}
                />
              ) : viewMode === "groups" ? (
                <MemoGroupView
                  groups={memoGroups}
                  onUpdate={handleUpdateMemo}
                  onDelete={handleDeleteMemo}
                  onOpenDetail={handleOpenDetail}
                />
              ) : (
                <MemoListView
                  memos={filteredMemos}
                  onUpdate={handleUpdateMemo}
                  onDelete={handleDeleteMemo}
                  onOpenDetail={handleOpenDetail}
                  selectedMemoIds={selectedMemoIds}
                  onMemoSelect={handleMemoSelect}
                />
              )}
            </div>

            {/* AI機能説明 */}
            <Card className="border-dashed border-2">
              <CardContent className="text-center py-8">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Brain className="h-8 w-8 text-primary" />
                  <Target className="h-6 w-6 text-blue-500" />
                  <Zap className="h-6 w-6 text-yellow-500" />
                </div>
                <h3 className="mb-2">AI ベクトル解析システム</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  文書の意味的表現をベクトル化し、高精度な類似度計算とタグ提案を実現
                </p>
                <div className="text-xs text-muted-foreground grid grid-cols-2 gap-2 max-w-md mx-auto">
                  <div>• ファイル内容の自動抽出</div>
                  <div>• AI による自動タグ付け</div>
                  <div>• ベクトル類似度計算</div>
                  <div>• インテリジェントグルーピング</div>
                  <div>• AI タグ自動提案</div>
                  <div>• 高度な検索・ハイライト</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* 知識の統合サマリーモーダル */}
      <KnowledgeSummaryModal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        selectedMemos={selectedMemos}
        onSaveAsMemo={handleSaveAsMemo}
      />

      {/* メモ詳細モーダル */}
      <MemoDetailModal
        memo={detailMemo}
        isOpen={isDetailModalOpen}
        onClose={handleCloseDetail}
        onUpdate={handleUpdateMemo}
        onDelete={handleDeleteMemo}
      />

      {/* 一括削除確認ダイアログ */}
      <AlertDialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              選択したファイルを削除しますか？
            </AlertDialogTitle>
            <AlertDialogDescription>
              選択された{selectedMemoIds.length}
              件のファイルを完全に削除します。この操作は取り消すことができません。
              <div className="mt-3 p-3 bg-muted rounded-md">
                <div className="text-sm font-medium mb-2">
                  削除予定のファイル:
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {selectedMemos.slice(0, 5).map((memo) => (
                    <div key={memo.id} className="text-sm">
                      • {memo.title}
                    </div>
                  ))}
                  {selectedMemos.length > 5 && (
                    <div className="text-sm text-muted-foreground">
                      ...他 {selectedMemos.length - 5} 件
                    </div>
                  )}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkDeleting}>
              キャンセル
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDeleteConfirm}
              disabled={isBulkDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isBulkDeleting ? (
                <>
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  削除中... ({selectedMemoIds.length}件)
                </>
              ) : (
                <>
                  <Trash2 className="h-3 w-3 mr-2" />
                  {selectedMemoIds.length}件を削除する
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
