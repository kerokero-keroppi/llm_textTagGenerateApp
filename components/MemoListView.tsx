import React from 'react';
import { MemoCard } from './MemoCard';
import { Card, CardContent } from './ui/card';
import { Memo } from '../types/memo';
import { FileText } from 'lucide-react';

interface MemoListViewProps {
  memos: Memo[];
  onUpdate: (id: string, updates: Partial<Memo>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenDetail: (id: string) => void;
  selectedMemoIds: string[];
  onMemoSelect: (memoId: string, checked: boolean) => void;
}

export function MemoListView({ 
  memos, 
  onUpdate, 
  onDelete, 
  onOpenDetail,
  selectedMemoIds,
  onMemoSelect
}: MemoListViewProps) {
  // メモが存在しない場合の表示
  if (!memos || memos.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">メモが見つかりません</h3>
          <p className="text-muted-foreground">
            検索条件を変更するか、新しいメモを作成してください。
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {memos.map((memo) => (
        <MemoCard
          key={`list-memo-${memo.id}`}
          memo={memo}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onOpenDetail={onOpenDetail}
          isSelected={selectedMemoIds.includes(memo.id)}
          onSelect={onMemoSelect}
          showCheckbox={true}
        />
      ))}
    </div>
  );
}