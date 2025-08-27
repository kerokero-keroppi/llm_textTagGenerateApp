import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Loader2, Sparkles, MoreHorizontal, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AIRefineToolbarProps {
  selectedText: string;
  position: { x: number; y: number };
  onRefine: (action: string, text: string) => Promise<string>;
  onClose: () => void;
  onApply: (refinedText: string) => void;
}

const refineActions = [
  {
    id: 'summarize',
    label: '要約する',
    icon: '📝',
    description: '選択したテキストを簡潔に要約',
    color: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  {
    id: 'rephrase',
    label: '表現を変える',
    icon: '🔄',
    description: '異なる表現で言い換え',
    color: 'bg-green-50 text-green-700 border-green-200'
  },
  {
    id: 'expand',
    label: 'もっと詳しく',
    icon: '📚',
    description: '内容を詳しく展開',
    color: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  {
    id: 'counterpoint',
    label: '反論を探す',
    icon: '⚖️',
    description: '対立する観点を提示',
    color: 'bg-orange-50 text-orange-700 border-orange-200'
  },
  {
    id: 'clarify',
    label: '明確にする',
    icon: '💡',
    description: '曖昧な表現を明確化',
    color: 'bg-yellow-50 text-yellow-700 border-yellow-200'
  },
  {
    id: 'formalize',
    label: '文体を整える',
    icon: '📄',
    description: 'よりフォーマルな文体に',
    color: 'bg-gray-50 text-gray-700 border-gray-200'
  }
];

export function AIRefineToolbar({ 
  selectedText, 
  position, 
  onRefine, 
  onClose, 
  onApply 
}: AIRefineToolbarProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAction, setCurrentAction] = useState<string | null>(null);
  const [refinedText, setRefinedText] = useState<string>('');
  const [showMore, setShowMore] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);

  const handleRefine = async (action: string) => {
    setIsProcessing(true);
    setCurrentAction(action);
    setRefinedText('');
    setProcessingProgress(0);

    try {
      // プログレス表示の模擬
      const progressInterval = setInterval(() => {
        setProcessingProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 15;
        });
      }, 200);

      const result = await onRefine(action, selectedText);
      
      clearInterval(progressInterval);
      setProcessingProgress(100);
      
      setTimeout(() => {
        setRefinedText(result);
        setIsProcessing(false);
        setProcessingProgress(0);
      }, 300);
    } catch (error) {
      setIsProcessing(false);
      setProcessingProgress(0);
      console.error('AI処理エラー:', error);
    }
  };

  const handleApply = () => {
    onApply(refinedText);
    onClose();
  };

  const visibleActions = showMore ? refineActions : refineActions.slice(0, 4);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -10 }}
        transition={{ duration: 0.15 }}
        className="fixed z-50"
        style={{
          left: Math.max(10, Math.min(position.x, window.innerWidth - 400)),
          top: Math.max(10, position.y - 80)
        }}
      >
        <Card className="shadow-lg border-primary/20 bg-background/95 backdrop-blur-sm max-w-sm">
          {!refinedText && !isProcessing ? (
            /* 初期状態: アクション選択 */
            <div className="p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-sm">AIリファイン・ブラシ</span>
                </div>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={onClose}
                  className="h-6 w-6 p-0"
                >
                  ×
                </Button>
              </div>

              <div className="text-xs text-muted-foreground bg-muted/30 p-2 rounded">
                <span className="text-primary">{selectedText.length}文字</span>を選択中
                <div className="truncate mt-1 italic">"{selectedText.substring(0, 40)}..."</div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {visibleActions.map((action) => (
                  <Button
                    key={action.id}
                    size="sm"
                    variant="outline"
                    onClick={() => handleRefine(action.id)}
                    className={`h-auto p-2 flex flex-col items-start text-left ${action.color}`}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span>{action.icon}</span>
                      <span className="text-xs">{action.label}</span>
                    </div>
                    <div className="text-xs opacity-70 leading-tight">
                      {action.description}
                    </div>
                  </Button>
                ))}
              </div>

              {refineActions.length > 4 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowMore(!showMore)}
                  className="w-full text-xs h-6 flex items-center gap-1"
                >
                  <MoreHorizontal className="h-3 w-3" />
                  {showMore ? '少なく表示' : 'さらに表示'}
                  <ChevronDown className={`h-3 w-3 transition-transform ${showMore ? 'rotate-180' : ''}`} />
                </Button>
              )}
            </div>
          ) : isProcessing ? (
            /* 処理中 */
            <div className="p-4 space-y-3 text-center">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span className="text-sm">AIが処理中...</span>
              </div>
              
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground">
                  {refineActions.find(a => a.id === currentAction)?.label}を実行中
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${processingProgress}%` }}
                  />
                </div>
              </div>

              <Button 
                size="sm" 
                variant="outline" 
                onClick={onClose}
                className="text-xs"
              >
                キャンセル
              </Button>
            </div>
          ) : (
            /* 結果表示 */
            <div className="p-3 space-y-3 max-w-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>{refineActions.find(a => a.id === currentAction)?.icon}</span>
                  <span className="text-sm">結果</span>
                  <Badge variant="outline" className="text-xs">
                    {refineActions.find(a => a.id === currentAction)?.label}
                  </Badge>
                </div>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={onClose}
                  className="h-6 w-6 p-0"
                >
                  ×
                </Button>
              </div>

              <div className="space-y-3">
                <div className="text-xs text-muted-foreground">
                  <div className="bg-muted/30 p-2 rounded text-gray-600">
                    <div className="opacity-70">元のテキスト:</div>
                    <div className="italic">"{selectedText.substring(0, 60)}..."</div>
                  </div>
                </div>

                <div className="bg-primary/5 border border-primary/20 p-3 rounded text-sm max-h-40 overflow-y-auto">
                  {refinedText}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRefinedText('');
                      setCurrentAction(null);
                    }}
                    className="flex-1 text-xs"
                  >
                    🔄 やり直し
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleApply}
                    className="flex-1 text-xs"
                  >
                    ✅ 適用
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}