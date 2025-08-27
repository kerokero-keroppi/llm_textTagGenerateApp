import React from 'react';
import { MemoGroup, Memo } from '../types/memo';
import { MemoCard } from './MemoCard';
import { Card, CardContent, CardHeader } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Users, Target, Tag, FileText } from 'lucide-react';

interface MemoGroupViewProps {
  groups: MemoGroup[];
  onUpdate: (id: string, updates: Partial<Memo>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenDetail: (memoId: string) => void;
}

export function MemoGroupView({ groups, onUpdate, onDelete, onOpenDetail }: MemoGroupViewProps) {
  if (groups.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">グループが見つかりません</h3>
          <p className="text-muted-foreground">
            類似度閾値を下げるか、検索条件を変更してください。
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.id} className="space-y-3">
          {group.memos.length > 1 ? (
            // グループ表示
            <Card className="border-l-4 border-l-primary">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <h3 className="font-medium">
                      類似ファイルグループ
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {group.memos.length}件のファイル
                    </Badge>
                    <Badge variant="secondary">
                      類似度 {Math.round(group.averageSimilarity * 100)}%
                    </Badge>
                    {group.vectorSimilarity !== undefined && (
                      <Badge variant="outline" className="text-xs">
                        <Target className="h-2 w-2 mr-1" />
                        ベクトル {Math.round(group.vectorSimilarity * 100)}%
                      </Badge>
                    )}
                  </div>
                </div>
                
                {/* 共通タグの表示 */}
                {group.tags.length > 0 && (
                  <div className="flex items-center gap-2 mt-2">
                    <Tag className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">共通タグ:</span>
                    <div className="flex gap-1">
                      {group.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {group.memos.map((memo) => (
                    <MemoCard
                      key={`group-${group.id}-memo-${memo.id}`}
                      memo={memo}
                      onUpdate={onUpdate}
                      onDelete={onDelete}
                      onOpenDetail={onOpenDetail}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            // 単独メモ表示
            <MemoCard
              key={`single-memo-${group.memos[0].id}`}
              memo={group.memos[0]}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onOpenDetail={onOpenDetail}
            />
          )}
        </div>
      ))}
      
      {/* グループ化の統計情報 */}
      <Card className="border-dashed">
        <CardContent className="text-center py-6">
          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{groups.filter(g => g.memos.length > 1).length} グループ</span>
            </div>
            <div className="flex items-center gap-1">
              <FileText className="h-4 w-4" />
              <span>{groups.reduce((total, g) => total + g.memos.length, 0)} ファイル</span>
            </div>
            <div className="flex items-center gap-1">
              <Tag className="h-4 w-4" />
              <span>{groups.reduce((total, g) => total + g.tags.length, 0)} 共通タグ</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}