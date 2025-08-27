import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card, CardContent } from './ui/card';
import { AIRefineToolbar } from './AIRefineToolbar';
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Link, 
  Quote, 
  Code,
  Eye,
  Edit3,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Upload
} from 'lucide-react';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function MarkdownEditor({ value, onChange, placeholder, autoFocus }: MarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImages, setUploadingImages] = useState<{[key: string]: number}>({});
  
  // AIリファイン・ブラシ関連のstate
  const [selectedText, setSelectedText] = useState('');
  const [selectionStart, setSelectionStart] = useState(0);
  const [selectionEnd, setSelectionEnd] = useState(0);
  const [toolbarPosition, setToolbarPosition] = useState({ x: 0, y: 0 });
  const [showAIToolbar, setShowAIToolbar] = useState(false);

  // マークダウンをHTMLに変換（簡易版）
  const convertMarkdownToHtml = (markdown: string) => {
    return markdown
      // 画像
      .replace(/!\[([^\]]*)\]\(([^)]*)\)/gim, '<img src="$2" alt="$1" style="max-width: 100%; height: auto; border-radius: 8px; margin: 8px 0;" />')
      // 見出し
      .replace(/^### (.*$)/gim, '<h3 style="margin: 16px 0 8px 0; font-size: 1.125rem; font-weight: 600;">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 style="margin: 20px 0 10px 0; font-size: 1.25rem; font-weight: 600;">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 style="margin: 24px 0 12px 0; font-size: 1.5rem; font-weight: 600;">$1</h1>')
      // 太字
      .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
      // 斜体
      .replace(/\*(.*?)\*/gim, '<em>$1</em>')
      // コードブロック
      .replace(/```([\s\S]*?)```/gim, '<pre style="background: #f4f4f5; padding: 12px; border-radius: 6px; overflow-x: auto; margin: 12px 0;"><code>$1</code></pre>')
      // インラインコード
      .replace(/`([^`]*)`/gim, '<code style="background: #f4f4f5; padding: 2px 6px; border-radius: 4px; font-family: monospace;">$1</code>')
      // リンク
      .replace(/\[([^\]]*)\]\(([^)]*)\)/gim, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: #3b82f6; text-decoration: underline;">$1</a>')
      // 引用
      .replace(/^> (.*)$/gim, '<blockquote style="border-left: 4px solid #e5e7eb; padding-left: 16px; margin: 12px 0; font-style: italic; color: #6b7280;">$1</blockquote>')
      // 順序なしリスト
      .replace(/^\* (.*)$/gim, '<li style="margin: 4px 0;">$1</li>')
      .replace(/(<li.*<\/li>)/s, '<ul style="margin: 8px 0; padding-left: 20px;">$1</ul>')
      // 順序ありリスト
      .replace(/^\d+\. (.*)$/gim, '<li style="margin: 4px 0;">$1</li>')
      .replace(/(<li.*<\/li>)/s, '<ol style="margin: 8px 0; padding-left: 20px;">$1</ol>')
      // 改行
      .replace(/\n/gim, '<br>');
  };

  // テキストエリアに文字列を挿入
  const insertText = useCallback((before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    
    const newText = value.substring(0, start) + before + selectedText + after + value.substring(end);
    onChange(newText);

    // カーソル位置を調整
    setTimeout(() => {
      if (textarea) {
        const newCursorPos = start + before.length + selectedText.length + after.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
        textarea.focus();
      }
    }, 0);
  }, [value, onChange]);

  // テキスト選択時の処理
  const handleTextSelection = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.substring(start, end);

    if (selected.trim().length > 0 && selected.length <= 500) { // 最大500文字まで
      setSelectedText(selected);
      setSelectionStart(start);
      setSelectionEnd(end);

      // ツールバーの位置を計算
      const textareaRect = textarea.getBoundingClientRect();
      const textBeforeSelection = value.substring(0, start);
      const lines = textBeforeSelection.split('\n');
      const currentLine = lines.length;
      const currentColumn = lines[lines.length - 1].length;
      
      // 簡易的な位置計算（実際のフォントサイズと行高に基づく）
      const fontSize = 16; // 1rem
      const lineHeight = fontSize * 1.6;
      const charWidth = fontSize * 0.6; // 等幅フォントの概算
      
      const x = textareaRect.left + currentColumn * charWidth;
      const y = textareaRect.top + (currentLine - 1) * lineHeight;

      setToolbarPosition({ 
        x: Math.max(10, Math.min(x, window.innerWidth - 400)), 
        y: Math.max(10, y - 80) 
      });
      setShowAIToolbar(true);
    } else {
      setShowAIToolbar(false);
    }
  }, [value]);

  // AI処理の模擬実装
  const handleAIRefine = useCallback(async (action: string, text: string): Promise<string> => {
    // 実際の実装ではAI APIを呼び出し
    await new Promise(resolve => setTimeout(resolve, 1500)); // 処理時間の模擬

    switch (action) {
      case 'summarize':
        return `【要約】${text.substring(0, 50)}...（要約処理により簡潔にまとめられました）`;
      
      case 'rephrase':
        return `${text}を別の表現で言い換えると、より理解しやすい形で表現することができます。`;
      
      case 'expand':
        return `${text}\n\nこの内容をより詳しく説明すると、背景として考慮すべき要因がいくつかあります。まず第一に、現在の状況を正確に把握することが重要です。さらに、将来的な展望も含めて検討する必要があります。`;
      
      case 'counterpoint':
        return `${text}\n\n【反対の観点】\n一方で、異なる視点から見ると、この考え方には以下のような課題や疑問点が存在する可能性があります。代替案として別のアプローチも検討する価値があるかもしれません。`;
      
      case 'clarify':
        return `${text.replace(/。/g, '、つまり具体的には').replace(/、$/, '。')}という意味で、より明確に表現すると理解しやすくなります。`;
      
      case 'formalize':
        return `${text}に関しまして、正式な表現で申し上げますと、当該事項につきましては適切な検討を行い、最適な解決策を見出すことが重要であると考えられます。`;
      
      default:
        return `${text}（${action}により処理されました）`;
    }
  }, []);

  // リファインされたテキストを適用
  const handleApplyRefinedText = useCallback((refinedText: string) => {
    const newValue = value.substring(0, selectionStart) + refinedText + value.substring(selectionEnd);
    onChange(newValue);
    setShowAIToolbar(false);
    
    // カーソル位置を調整
    setTimeout(() => {
      if (textareaRef.current) {
        const newCursorPos = selectionStart + refinedText.length;
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        textareaRef.current.focus();
      }
    }, 0);
  }, [value, selectionStart, selectionEnd, onChange]);

  // 画像アップロード処理
  const handleImageUpload = useCallback(async (files: FileList) => {
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) {
        alert('画像ファイルのみアップロード可能です');
        continue;
      }

      if (file.size > 5 * 1024 * 1024) { // 5MB制限
        alert('ファイルサイズは5MB以下にしてください');
        continue;
      }

      const fileId = Date.now().toString() + Math.random().toString(36);
      
      // アップロード進捗の表示
      setUploadingImages(prev => ({ ...prev, [fileId]: 0 }));
      
      // 模擬アップロード進捗
      const interval = setInterval(() => {
        setUploadingImages(prev => {
          const currentProgress = prev[fileId] || 0;
          if (currentProgress >= 100) {
            clearInterval(interval);
            return prev;
          }
          return { ...prev, [fileId]: currentProgress + 20 };
        });
      }, 100);

      // ファイルをBase64に変換（実際の実装ではクラウドストレージを使用）
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageUrl = e.target?.result as string;
        const altText = file.name.replace(/\.[^/.]+$/, ""); // 拡張子を除去
        const markdownImage = `![${altText}](${imageUrl})`;
        
        // 画像をマークダウンに挿入
        insertText(markdownImage + '\n\n');
        
        // アップロード完了
        setTimeout(() => {
          setUploadingImages(prev => {
            const { [fileId]: _, ...rest } = prev;
            return rest;
          });
        }, 500);
      };
      
      reader.readAsDataURL(file);
    }
  }, [insertText]);

  const handleImageButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleImageUpload(files);
    }
    e.target.value = ''; // リセット
  };

  // ドラッグ&ドロップ対応
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleImageUpload(files);
    }
  }, [handleImageUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const formatButtons = [
    { icon: Heading1, label: 'H1', action: () => insertText('# ', '') },
    { icon: Heading2, label: 'H2', action: () => insertText('## ', '') },
    { icon: Heading3, label: 'H3', action: () => insertText('### ', '') },
    { icon: Bold, label: '太字', action: () => insertText('**', '**') },
    { icon: Italic, label: '斜体', action: () => insertText('*', '*') },
    { icon: Code, label: 'コード', action: () => insertText('`', '`') },
    { icon: Link, label: 'リンク', action: () => insertText('[', '](url)') },
    { icon: ImageIcon, label: '画像', action: handleImageButtonClick },
    { icon: List, label: 'リスト', action: () => insertText('* ', '') },
    { icon: ListOrdered, label: '番号リスト', action: () => insertText('1. ', '') },
    { icon: Quote, label: '引用', action: () => insertText('> ', '') },
  ];

  return (
    <div className="space-y-4">
      {/* ツールバー */}
      <div className="flex items-center justify-between border-b pb-2">
        <div className="flex items-center gap-1 flex-wrap">
          {formatButtons.map((button, index) => (
            <Button
              key={index}
              size="sm"
              variant="ghost"
              onClick={button.action}
              title={button.label}
              className="h-8 px-2"
            >
              <button.icon className="h-3 w-3" />
            </Button>
          ))}
        </div>
        
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'edit' | 'preview')}>
          <TabsList className="grid w-32 grid-cols-2">
            <TabsTrigger value="edit" className="text-xs">
              <Edit3 className="h-3 w-3 mr-1" />
              編集
            </TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">
              <Eye className="h-3 w-3 mr-1" />
              プレビュー
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* アップロード中の画像 */}
      {Object.entries(uploadingImages).map(([fileId, progress]) => (
        <Card key={fileId} className="p-3 bg-muted/30">
          <div className="flex items-center gap-3">
            <Upload className="h-4 w-4 text-muted-foreground animate-pulse" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm">画像をアップロード中...</span>
                <span className="text-xs text-muted-foreground">{progress}%</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300" 
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </Card>
      ))}

      {/* 隠されたファイル入力 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* エディタエリア */}
      <div className="min-h-[400px] relative">
        {activeTab === 'edit' ? (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onSelect={handleTextSelection}
            onMouseUp={handleTextSelection}
            onKeyUp={handleTextSelection}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            placeholder={placeholder || "マークダウンで記述してください...\n\n# 見出し1\n## 見出し2\n### 見出し3\n\n**太字** *斜体* `コード`\n\n* リスト項目\n* リスト項目\n\n1. 番号付きリスト\n2. 番号付きリスト\n\n> 引用文\n\n[リンク](https://example.com)\n\n![画像](image-url)\n\n```\nコードブロック\n```\n\n💡 画像はドラッグ&ドロップまたは📷ボタンでアップロード\n✨ テキストを選択するとAIリファイン・ブラシが表示されます"}
            className="min-h-[400px] w-full border-none shadow-none resize-none focus-visible:ring-0 p-0 text-base leading-relaxed font-mono bg-transparent outline-none"
            autoFocus={autoFocus}
            style={{
              fontSize: '1rem',
              lineHeight: '1.6',
              fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace'
            }}
          />
        ) : (
          <Card className="min-h-[400px]">
            <CardContent className="p-4">
              <div
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{
                  __html: convertMarkdownToHtml(value || 'プレビューする内容がありません')
                }}
                style={{
                  fontSize: '1rem',
                  lineHeight: '1.6'
                }}
              />
            </CardContent>
          </Card>
        )}

        {/* AIリファイン・ブラシツールバー */}
        {showAIToolbar && selectedText && (
          <AIRefineToolbar
            selectedText={selectedText}
            position={toolbarPosition}
            onRefine={handleAIRefine}
            onClose={() => setShowAIToolbar(false)}
            onApply={handleApplyRefinedText}
          />
        )}
      </div>
    </div>
  );
}