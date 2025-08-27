import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Memo } from '../types/memo';
import { vectorSimilarityToScore } from '../utils/vectorUtils';
import { 
  ZoomIn, 
  ZoomOut, 
  RefreshCw, 
  Maximize, 
  Info,
  Network,
  MousePointer,
  Target,
  FileText
} from 'lucide-react';

interface GraphNode {
  id: string;
  memo: Memo;
  x: number;
  y: number;
  radius: number;
  isSelected: boolean;
  isDragging: boolean;
}

interface GraphEdge {
  from: string;
  to: string;
  similarity: number;
  thickness: number;
  type: 'vector' | 'tag' | 'mixed';
}

interface GraphViewProps {
  memos: Memo[];
  selectedMemoId?: string | null;
  onSelectMemo: (memoId: string) => void;
  onOpenMemo: (memoId: string) => void;
  similarityThreshold: number;
}

export function GraphView({ 
  memos, 
  selectedMemoId, 
  onSelectMemo, 
  onOpenMemo,
  similarityThreshold 
}: GraphViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  // メモ間の類似度を計算（ベクトル + タグベース）
  const calculateSimilarity = useCallback((memo1: Memo, memo2: Memo): { similarity: number; type: 'vector' | 'tag' | 'mixed' } => {
    let vectorSimilarity = 0;
    let tagSimilarity = 0;

    // ベクトル類似度を計算
    if (memo1.documentVector && memo2.documentVector) {
      try {
        vectorSimilarity = vectorSimilarityToScore(memo1.documentVector, memo2.documentVector);
      } catch (error) {
        console.warn('ベクトル類似度計算エラー:', error);
        vectorSimilarity = 0;
      }
    }

    // タグベースの類似度を計算
    const commonTags = memo1.tags.filter(tag => memo2.tags.includes(tag));
    const totalTags = new Set([...memo1.tags, ...memo2.tags]).size;
    
    if (totalTags > 0) {
      tagSimilarity = commonTags.length / totalTags;
    }
    
    // タイトルの類似度も簡易計算
    const title1Words = memo1.title.toLowerCase().split(/\s+/);
    const title2Words = memo2.title.toLowerCase().split(/\s+/);
    const commonWords = title1Words.filter(word => title2Words.includes(word));
    const titleSimilarity = commonWords.length / Math.max(title1Words.length, title2Words.length);
    
    tagSimilarity = tagSimilarity * 0.7 + titleSimilarity * 0.3;

    // 最終的な類似度と種別を決定
    let finalSimilarity: number;
    let type: 'vector' | 'tag' | 'mixed';

    if (vectorSimilarity > 0 && tagSimilarity > 0) {
      finalSimilarity = Math.max(vectorSimilarity, tagSimilarity);
      type = 'mixed';
    } else if (vectorSimilarity > 0) {
      finalSimilarity = vectorSimilarity;
      type = 'vector';
    } else {
      finalSimilarity = tagSimilarity;
      type = 'tag';
    }

    return { similarity: finalSimilarity, type };
  }, []);

  // グラフデータの初期化
  useEffect(() => {
    if (!memos.length) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxRadius = Math.min(canvas.width, canvas.height) * 0.3;

    // ノードを円形に配置
    const newNodes: GraphNode[] = memos.map((memo, index) => {
      const angle = (index / memos.length) * 2 * Math.PI;
      const radius = memo.id === selectedMemoId ? 25 : 15;
      const distance = memo.id === selectedMemoId ? 0 : maxRadius;
      
      return {
        id: memo.id,
        memo,
        x: centerX + Math.cos(angle) * distance,
        y: centerY + Math.sin(angle) * distance,
        radius,
        isSelected: memo.id === selectedMemoId,
        isDragging: false
      };
    });

    // エッジを計算
    const newEdges: GraphEdge[] = [];
    for (let i = 0; i < memos.length; i++) {
      for (let j = i + 1; j < memos.length; j++) {
        const { similarity, type } = calculateSimilarity(memos[i], memos[j]);
        if (similarity >= similarityThreshold) {
          newEdges.push({
            from: memos[i].id,
            to: memos[j].id,
            similarity,
            type,
            thickness: Math.max(1, similarity * 4)
          });
        }
      }
    }

    setNodes(newNodes);
    setEdges(newEdges);
  }, [memos, selectedMemoId, similarityThreshold, calculateSimilarity]);

  // キャンバス描画
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // キャンバスクリア
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // エッジを描画
    edges.forEach(edge => {
      const fromNode = nodes.find(n => n.id === edge.from);
      const toNode = nodes.find(n => n.id === edge.to);
      
      if (!fromNode || !toNode) return;

      ctx.beginPath();
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
      
      // エッジの色を種別によって変更
      switch (edge.type) {
        case 'vector':
          ctx.strokeStyle = `rgba(34, 197, 94, ${edge.similarity})`; // 緑
          break;
        case 'tag':
          ctx.strokeStyle = `rgba(59, 130, 246, ${edge.similarity})`; // 青
          break;
        case 'mixed':
          ctx.strokeStyle = `rgba(168, 85, 247, ${edge.similarity})`; // 紫
          break;
      }
      
      ctx.lineWidth = edge.thickness;
      ctx.stroke();
    });

    // ノードを描画
    nodes.forEach(node => {
      const isHovered = hoveredNode === node.id;
      
      // ノードの影
      ctx.beginPath();
      ctx.arc(node.x + 2, node.y + 2, node.radius, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fill();

      // ノード本体
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, 2 * Math.PI);
      
      // ファイルタイプやステータスに応じて色を変更
      if (node.isSelected) {
        ctx.fillStyle = '#3b82f6';
      } else if (isHovered) {
        ctx.fillStyle = '#6366f1';
      } else if (node.memo.aiGenerated) {
        ctx.fillStyle = '#10b981'; // AI生成は緑
      } else if (node.memo.processingStatus !== 'completed') {
        ctx.fillStyle = '#f59e0b'; // 処理中は黄色
      } else {
        ctx.fillStyle = '#e5e7eb';
      }
      ctx.fill();
      
      ctx.strokeStyle = node.isSelected ? '#1d4ed8' : '#d1d5db';
      ctx.lineWidth = node.isSelected ? 3 : 1;
      ctx.stroke();

      // ノード内のテキスト（最初の文字）
      if (node.radius >= 15) {
        ctx.fillStyle = node.isSelected || isHovered ? 'white' : '#374151';
        ctx.font = `${Math.max(10, node.radius * 0.6)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          node.memo.title.charAt(0).toUpperCase(),
          node.x,
          node.y
        );
      }
    });

    ctx.restore();
  }, [nodes, edges, zoom, pan, hoveredNode]);

  // マウスイベント処理
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    // ノードをクリックしたかチェック
    const clickedNode = nodes.find(node => {
      const dx = x - node.x;
      const dy = y - node.y;
      return Math.sqrt(dx * dx + dy * dy) <= node.radius;
    });

    if (clickedNode) {
      if (e.detail === 2) { // ダブルクリック
        onOpenMemo(clickedNode.id);
      } else {
        onSelectMemo(clickedNode.id);
      }
    } else {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [nodes, zoom, pan, onSelectMemo, onOpenMemo]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    } else {
      // ホバー検出
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left - pan.x) / zoom;
      const y = (e.clientY - rect.top - pan.y) / zoom;

      const hoveredNode = nodes.find(node => {
        const dx = x - node.x;
        const dy = y - node.y;
        return Math.sqrt(dx * dx + dy * dy) <= node.radius;
      });

      setHoveredNode(hoveredNode ? hoveredNode.id : null);
    }
  }, [isDragging, dragStart, nodes, zoom, pan]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // ズーム制御
  const handleZoomIn = () => setZoom(prev => Math.min(prev * 1.2, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev / 1.2, 0.5));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // キャンバスサイズ設定
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = () => {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const selectedMemo = selectedMemoId ? memos.find(m => m.id === selectedMemoId) : null;
  const hoveredMemo = hoveredNode ? memos.find(m => m.id === hoveredNode) : null;

  return (
    <div className="space-y-4">
      {/* コントロールパネル */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2">
              <Network className="h-4 w-4" />
              🌐 ダイナミック・グラフビュー
            </h2>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleZoomOut}>
                <ZoomOut className="h-3 w-3" />
              </Button>
              <Badge variant="outline" className="text-xs">
                {Math.round(zoom * 100)}%
              </Badge>
              <Button size="sm" variant="outline" onClick={handleZoomIn}>
                <ZoomIn className="h-3 w-3" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleResetView}>
                <RefreshCw className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <MousePointer className="h-3 w-3" />
              <span>ドラッグで移動、クリックで選択、ダブルクリックで開く</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-1 bg-green-500 rounded"></div>
              <span>ベクトル類似度</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-1 bg-blue-500 rounded"></div>
              <span>タグ類似度</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-1 bg-purple-500 rounded"></div>
              <span>混合類似度</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* グラフエリア */}
      <Card className="relative">
        <div ref={containerRef} className="h-96 bg-muted/10 rounded-lg overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className="cursor-grab active:cursor-grabbing"
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* ホバー情報表示 */}
        {hoveredMemo && !isDragging && (
          <div className="absolute top-4 left-4 max-w-xs">
            <Card className="border-primary/20 bg-background/95 backdrop-blur-sm">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-3 w-3" />
                  <h4 className="font-medium">{hoveredMemo.title}</h4>
                  {hoveredMemo.aiGenerated && (
                    <Badge variant="outline" className="text-xs">AI</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                  {hoveredMemo.extractedContent.substring(0, 100)}...
                </p>
                <div className="flex flex-wrap gap-1">
                  {hoveredMemo.tags.slice(0, 3).map(tag => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {hoveredMemo.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{hoveredMemo.tags.length - 3}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 選択メモ情報 */}
        {selectedMemo && (
          <div className="absolute bottom-4 left-4 max-w-xs">
            <Card className="border-primary bg-primary/5">
              <CardContent className="p-3">
                <h4 className="text-primary mb-1">選択中: {selectedMemo.title}</h4>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>関連ファイル: {edges.filter(e => e.from === selectedMemo.id || e.to === selectedMemo.id).length}件</p>
                  <p>タグ: {selectedMemo.tags.join(', ') || 'なし'}</p>
                  <p>形式: {selectedMemo.fileType.toUpperCase()}</p>
                  {selectedMemo.documentVector && (
                    <div className="flex items-center gap-1">
                      <Target className="h-3 w-3" />
                      <span>ベクトル解析済み</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </Card>

      {/* 統計情報 */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-4 gap-4 text-center text-xs">
            <div>
              <div className="text-muted-foreground">ノード数</div>
              <div className="text-lg font-medium">{nodes.length}</div>
            </div>
            <div>
              <div className="text-muted-foreground">接続数</div>
              <div className="text-lg font-medium">{edges.length}</div>
            </div>
            <div>
              <div className="text-muted-foreground">平均関連度</div>
              <div className="text-lg font-medium">
                {edges.length > 0 
                  ? Math.round((edges.reduce((sum, e) => sum + e.similarity, 0) / edges.length) * 100)
                  : 0
                }%
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">孤立ノード</div>
              <div className="text-lg font-medium">
                {nodes.filter(node => 
                  !edges.some(edge => edge.from === node.id || edge.to === node.id)
                ).length}
              </div>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t">
            <div className="grid grid-cols-3 gap-4 text-center text-xs">
              <div>
                <div className="text-muted-foreground">ベクトル接続</div>
                <div className="text-green-600">{edges.filter(e => e.type === 'vector').length}</div>
              </div>
              <div>
                <div className="text-muted-foreground">タグ接続</div>
                <div className="text-blue-600">{edges.filter(e => e.type === 'tag').length}</div>
              </div>
              <div>
                <div className="text-muted-foreground">混合接続</div>
                <div className="text-purple-600">{edges.filter(e => e.type === 'mixed').length}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}