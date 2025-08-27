import React from 'react';
import { Card, CardContent, CardHeader } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Memo } from '../types/memo';
import { Lightbulb, ExternalLink, TrendingUp } from 'lucide-react';

interface RelatedMemo {
  memo: Memo;
  relevanceScore: number;
  relevantExcerpt: string;
}

interface InspirationPanelProps {
  currentMemo: Memo;
  relatedMemos: RelatedMemo[];
  onOpenMemo: (memoId: string) => void;
}

export function InspirationPanel({ currentMemo, relatedMemos, onOpenMemo }: InspirationPanelProps) {
  const formatRelevanceScore = (score: number) => {
    return Math.round(score * 100);
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-blue-600';
    if (score >= 0.4) return 'text-orange-600';
    return 'text-muted-foreground';
  };

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <h3 className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-yellow-500" />
          💡 インスピレーション
        </h3>
        <p className="text-xs text-muted-foreground">
          現在の内容と関連性の高いメモ
        </p>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {relatedMemos.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Lightbulb className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">関連するメモが見つかりません</p>
            <p className="text-xs">
              もう少し内容を追加してみてください
            </p>
          </div>
        ) : (
          relatedMemos.map((related, index) => (
            <Card 
              key={related.memo.id} 
              className="cursor-pointer hover:bg-muted/30 transition-colors border-muted"
              onClick={() => onOpenMemo(related.memo.id)}
            >
              <CardContent className="p-3 space-y-2">
                {/* メモタイトルと関連スコア */}
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm line-clamp-1 flex-1">
                    {related.memo.title}
                  </h4>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <TrendingUp className="h-3 w-3 text-muted-foreground" />
                    <span className={`text-xs ${getScoreColor(related.relevanceScore)}`}>
                      {formatRelevanceScore(related.relevanceScore)}%
                    </span>
                  </div>
                </div>

                {/* 関連部分の抜粋 */}
                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {related.relevantExcerpt}
                </p>

                {/* タグ表示 */}
                {related.memo.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {related.memo.tags.slice(0, 2).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs px-1 py-0 h-5">
                        {tag}
                      </Badge>
                    ))}
                    {related.memo.tags.length > 2 && (
                      <Badge variant="outline" className="text-xs px-1 py-0 h-5">
                        +{related.memo.tags.length - 2}
                      </Badge>
                    )}
                  </div>
                )}

                {/* アクション */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground">
                    {new Date(related.memo.updatedAt).toLocaleDateString('ja-JP', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs">
                    <ExternalLink className="h-3 w-3 mr-1" />
                    開く
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}

        {/* フッター情報 */}
        <div className="pt-2 border-t text-xs text-muted-foreground">
          <p className="flex items-center gap-1">
            <span>💡</span>
            <span>AI が内容を分析して関連メモを提案</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}