import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Progress } from './ui/progress';
import { Memo } from '../types/memo';
import { 
  FileText, 
  Brain, 
  Zap, 
  Check, 
  Loader2,
  BookOpen,
  TrendingUp,
  Save
} from 'lucide-react';

interface KnowledgeSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMemos: Memo[];
  onSaveAsMemo: (title: string, content: string) => void;
}

export function KnowledgeSummaryModal({ 
  isOpen, 
  onClose, 
  selectedMemos, 
  onSaveAsMemo 
}: KnowledgeSummaryModalProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedSummary, setGeneratedSummary] = useState('');
  const [summaryTitle, setSummaryTitle] = useState('');
  const [generationStep, setGenerationStep] = useState('');

  // 要約生成の模擬処理
  const generateSummary = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    const steps = [
      { step: 'ファイル内容を分析中...', duration: 1000 },
      { step: 'キーワードを抽出中...', duration: 800 },
      { step: '関連性を解析中...', duration: 1200 },
      { step: '要約を生成中...', duration: 1500 },
      { step: '最終調整中...', duration: 700 }
    ];

    let currentProgress = 0;
    
    for (let i = 0; i < steps.length; i++) {
      setGenerationStep(steps[i].step);
      
      const stepProgress = 100 / steps.length;
      const targetProgress = (i + 1) * stepProgress;
      
      // プログレスバーのアニメーション
      const progressInterval = setInterval(() => {
        currentProgress += 2;
        setProgress(Math.min(currentProgress, targetProgress));
      }, steps[i].duration / 50);
      
      await new Promise(resolve => setTimeout(resolve, steps[i].duration));
      clearInterval(progressInterval);
      setProgress(targetProgress);
    }

    // 模擬要約生成（extractedContentを使用）
    const totalWords = selectedMemos.reduce((sum, memo) => sum + memo.extractedContent.length, 0);
    const allTags = [...new Set(selectedMemos.flatMap(memo => memo.tags))];
    const commonThemes = allTags.slice(0, 3);
    
    const mockSummary = `# 統合要約: ${commonThemes.join('・')}に関する知見

## 📋 概要
選択された${selectedMemos.length}件のファイル（総文字数: ${totalWords.toLocaleString()}文字）から重要なポイントを統合しました。

## 🔑 主要なテーマ
${commonThemes.map(theme => `* **${theme}**: 複数のファイルで言及されている重要な概念`).join('\n')}

## 💡 重要な洞察

### 共通パターン
${selectedMemos.slice(0, 2).map(memo => 
  `* **${memo.title}**: ${memo.extractedContent.substring(0, 100)}...`
).join('\n')}

### 発見された関連性
* テクニカルな観点からの共通点
* 実装上の課題と解決策の類似性  
* 学習プロセスにおける共通の障壁

## 🎯 アクションアイテム
1. 共通する課題の深掘り調査
2. 実装パターンの体系化
3. 学習効率の向上策の検討

## 📊 統計情報
* 分析対象ファイル数: ${selectedMemos.length}件
* 抽出されたキーワード: ${allTags.length}個
* 文字数合計: ${totalWords.toLocaleString()}文字
* 生成日時: ${new Date().toLocaleString('ja-JP')}

---
*この要約はAIによって自動生成されました。詳細は元のファイルを参照してください。*`;

    setGeneratedSummary(mockSummary);
    setSummaryTitle(`統合要約: ${commonThemes.join('・')} (${new Date().toLocaleDateString('ja-JP')})`);
    setIsGenerating(false);
    setGenerationStep('完了');
  };

  // モーダルが開かれたときに要約生成を開始
  useEffect(() => {
    if (isOpen && selectedMemos.length > 0 && !generatedSummary) {
      generateSummary();
    }
  }, [isOpen, selectedMemos]);

  // モーダルを閉じるときの処理
  const handleClose = () => {
    setGeneratedSummary('');
    setSummaryTitle('');
    setProgress(0);
    setIsGenerating(false);
    setGenerationStep('');
    onClose();
  };

  const handleSave = () => {
    onSaveAsMemo(summaryTitle, generatedSummary);
    handleClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            📝 知識の統合サマリー
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-4">
          {/* 選択されたファイルの概要 */}
          <Card>
            <CardHeader>
              <h3 className="flex items-center gap-2 text-sm">
                <FileText className="h-4 w-4" />
                選択されたファイル ({selectedMemos.length}件)
              </h3>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 max-h-32 overflow-y-auto">
                {selectedMemos.map((memo) => (
                  <div key={memo.id} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                    <div className="flex-1">
                      <div className="text-sm">{memo.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {memo.extractedContent.length}文字 • {memo.tags.length}タグ • {memo.fileType.toUpperCase()}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {memo.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {memo.tags.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{memo.tags.length - 2}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 生成プロセス */}
          {isGenerating && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-sm">{generationStep}</span>
                </div>
                <Progress value={progress} className="w-full" />
                <div className="text-xs text-muted-foreground mt-2">
                  AI が{selectedMemos.length}件のファイルを分析して統合要約を生成しています...
                </div>
              </CardContent>
            </Card>
          )}

          {/* 生成された要約 */}
          {generatedSummary && !isGenerating && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm">
                    <BookOpen className="h-4 w-4 text-green-600" />
                    生成された要約
                  </h3>
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                    <Check className="h-3 w-3 mr-1" />
                    生成完了
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={generatedSummary}
                  onChange={(e) => setGeneratedSummary(e.target.value)}
                  className="min-h-[300px] font-mono text-sm"
                  placeholder="生成された要約がここに表示されます..."
                />
                <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                  <span>{generatedSummary.length}文字</span>
                  <span>要約率: {Math.round((generatedSummary.length / selectedMemos.reduce((sum, memo) => sum + memo.extractedContent.length, 0)) * 100)}%</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 統計とインサイト */}
          {generatedSummary && !isGenerating && (
            <Card className="border-blue-200 bg-blue-50/50">
              <CardHeader>
                <h3 className="flex items-center gap-2 text-sm text-blue-700">
                  <TrendingUp className="h-4 w-4" />
                  分析結果
                </h3>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4 text-center text-xs">
                  <div>
                    <div className="text-muted-foreground">処理文字数</div>
                    <div className="text-blue-600">
                      {selectedMemos.reduce((sum, memo) => sum + memo.extractedContent.length, 0).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">抽出タグ</div>
                    <div className="text-blue-600">
                      {[...new Set(selectedMemos.flatMap(memo => memo.tags))].length}個
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">要約文字数</div>
                    <div className="text-blue-600">{generatedSummary.length}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">圧縮率</div>
                    <div className="text-blue-600">
                      {Math.round((1 - generatedSummary.length / selectedMemos.reduce((sum, memo) => sum + memo.extractedContent.length, 0)) * 100)}%
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter>
          <div className="flex items-center justify-between w-full">
            <div className="text-xs text-muted-foreground">
              💡 要約を編集してからメモとして保存できます
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                キャンセル
              </Button>
              {generatedSummary && !isGenerating && (
                <Button onClick={handleSave} className="flex items-center gap-2">
                  <Save className="h-3 w-3" />
                  新しいメモとして保存
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}