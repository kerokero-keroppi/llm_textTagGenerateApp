import React from 'react';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Search, X } from 'lucide-react';

interface SearchAndFilterProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  allTags: string[];
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
}

export function SearchAndFilter({
  searchQuery,
  onSearchChange,
  allTags,
  selectedTags,
  onToggleTag,
}: SearchAndFilterProps) {
  const clearFilters = () => {
    onSearchChange('');
    selectedTags.forEach(tag => onToggleTag(tag));
  };

  const hasFilters = searchQuery || selectedTags.length > 0;

  return (
    <div className="space-y-4">
      {/* 検索バー */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="メモを検索..."
          className="pl-10"
        />
      </div>

      {/* タグフィルター */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm">タグでフィルター</h4>
          {hasFilters && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearFilters}
              className="h-auto p-1 text-xs"
            >
              <X className="h-3 w-3 mr-1" />
              クリア
            </Button>
          )}
        </div>
        
        <div className="flex flex-wrap gap-2">
          {allTags.map((tag) => (
            <Badge
              key={tag}
              variant={selectedTags.includes(tag) ? "default" : "secondary"}
              className="cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => onToggleTag(tag)}
            >
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* フィルター状態の表示 */}
      {hasFilters && (
        <div className="text-sm text-muted-foreground">
          {searchQuery && (
            <span>「{searchQuery}」で検索中</span>
          )}
          {searchQuery && selectedTags.length > 0 && <span> • </span>}
          {selectedTags.length > 0 && (
            <span>{selectedTags.length}個のタグでフィルター中</span>
          )}
        </div>
      )}
    </div>
  );
}