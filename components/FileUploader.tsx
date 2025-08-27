import React, { useCallback, useState, useRef } from 'react';
import { AttachedFile } from '../types/memo';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { 
  Upload, 
  X, 
  FileText, 
  Image as ImageIcon, 
  File, 
  Download,
  Trash2,
  Paperclip
} from 'lucide-react';

interface FileUploaderProps {
  attachedFiles: AttachedFile[];
  onFilesAdd: (files: AttachedFile[]) => void;
  onFileRemove: (fileId: string) => void;
  maxFileSize?: number; // MB
  acceptedTypes?: string[];
}

export function FileUploader({ 
  attachedFiles, 
  onFilesAdd, 
  onFileRemove,
  maxFileSize = 10,
  acceptedTypes = ['image/*', '.pdf', '.txt', '.doc', '.docx', '.md']
}: FileUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<{[key: string]: number}>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return ImageIcon;
    if (type.includes('text') || type.includes('markdown')) return FileText;
    return File;
  };

  const processFiles = useCallback(async (files: FileList) => {
    const validFiles = Array.from(files).filter(file => {
      if (file.size > maxFileSize * 1024 * 1024) {
        alert(`ファイル "${file.name}" は最大サイズ (${maxFileSize}MB) を超えています`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newAttachedFiles: AttachedFile[] = [];

    for (const file of validFiles) {
      const fileId = Date.now().toString() + Math.random().toString(36);
      
      // 模擬アップロード進捗
      setUploadingFiles(prev => ({ ...prev, [fileId]: 0 }));
      
      // ファイルをBase64またはURL形式に変換（実際の実装ではクラウドストレージにアップロード）
      const url = URL.createObjectURL(file);
      
      // 模擬アップロード進捗の更新
      const interval = setInterval(() => {
        setUploadingFiles(prev => {
          const currentProgress = prev[fileId] || 0;
          if (currentProgress >= 100) {
            clearInterval(interval);
            const { [fileId]: _, ...rest } = prev;
            return rest;
          }
          return { ...prev, [fileId]: currentProgress + 10 };
        });
      }, 100);

      const attachedFile: AttachedFile = {
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type,
        url,
        uploadedAt: new Date(),
      };

      newAttachedFiles.push(attachedFile);
    }

    // 1秒後に完了として処理
    setTimeout(() => {
      onFilesAdd(newAttachedFiles);
      setUploadingFiles({});
    }, 1200);
  }, [maxFileSize, onFilesAdd]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
    // リセット
    e.target.value = '';
  }, [processFiles]);

  return (
    <div className="space-y-4">
      {/* ドロップゾーン */}
      <Card
        className={`border-2 border-dashed cursor-pointer transition-colors ${
          isDragOver ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
        }`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleFileSelect}
      >
        <CardContent className="flex flex-col items-center justify-center py-8">
          <Upload className="h-8 w-8 text-muted-foreground mb-4" />
          <p className="text-center text-muted-foreground mb-2">
            ファイルをドラッグ＆ドロップ、またはクリックして選択
          </p>
          <p className="text-xs text-muted-foreground">
            最大 {maxFileSize}MB • {acceptedTypes.join(', ')}
          </p>
        </CardContent>
      </Card>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={acceptedTypes.join(',')}
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* アップロード中のファイル */}
      {Object.entries(uploadingFiles).map(([fileId, progress]) => (
        <Card key={fileId} className="p-3">
          <div className="flex items-center gap-3">
            <Upload className="h-4 w-4 text-muted-foreground" />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm">アップロード中...</span>
                <span className="text-xs text-muted-foreground">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>
        </Card>
      ))}

      {/* 添付済みファイル一覧 */}
      {attachedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="flex items-center gap-2 text-sm">
            <Paperclip className="h-4 w-4" />
            添付ファイル ({attachedFiles.length})
          </h4>
          
          {attachedFiles.map((file) => {
            const FileIcon = getFileIcon(file.type);
            
            return (
              <Card key={file.id} className="p-3">
                <div className="flex items-center gap-3">
                  <FileIcon className="h-4 w-4 text-muted-foreground" />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm truncate">{file.name}</span>
                      <Badge variant="secondary" className="text-xs">
                        {formatFileSize(file.size)}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {file.uploadedAt.toLocaleDateString('ja-JP')}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = file.url;
                        link.download = file.name;
                        link.click();
                      }}
                      title="ダウンロード"
                    >
                      <Download className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onFileRemove(file.id)}
                      title="削除"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}