import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';
import { 
  Upload, 
  FileText, 
  File, 
  FileImage, 
  X,
  Loader2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface FileUploadMemoCreatorProps {
  onFileUpload: (file: File) => Promise<void>;
  isLoading?: boolean;
}

interface UploadFile {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
}

export function FileUploadMemoCreator({ onFileUpload, isLoading = false }: FileUploadMemoCreatorProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const supportedTypes = ['txt', 'md', 'docx', 'pdf'];
  const maxFileSize = 10 * 1024 * 1024; // 10MB

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf':
        return <File className="h-4 w-4 text-red-500" />;
      case 'docx':
        return <FileText className="h-4 w-4 text-blue-500" />;
      case 'md':
        return <FileText className="h-4 w-4 text-green-500" />;
      case 'txt':
        return <FileText className="h-4 w-4 text-gray-500" />;
      default:
        return <FileImage className="h-4 w-4 text-gray-500" />;
    }
  };

  const validateFile = (file: File): string | null => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    if (!supportedTypes.includes(extension || '')) {
      return `サポートされていないファイル形式です。対応形式: ${supportedTypes.join(', ')}`;
    }
    
    if (file.size > maxFileSize) {
      return 'ファイルサイズが10MBを超えています。';
    }
    
    return null;
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;

    const newUploadFiles: UploadFile[] = [];
    
    Array.from(files).forEach(file => {
      const error = validateFile(file);
      newUploadFiles.push({
        file,
        progress: 0,
        status: error ? 'error' : 'pending',
        error
      });
    });

    setUploadFiles(prev => [...prev, ...newUploadFiles]);

    // エラーがないファイルをアップロード開始
    for (const uploadFile of newUploadFiles) {
      if (uploadFile.status === 'pending') {
        await processFile(uploadFile);
      }
    }
  };

  const processFile = async (uploadFile: UploadFile) => {
    try {
      // ステータス更新: アップロード中
      setUploadFiles(prev => prev.map(f => 
        f.file === uploadFile.file 
          ? { ...f, status: 'uploading', progress: 30 } 
          : f
      ));

      // ステータス更新: 処理中
      setUploadFiles(prev => prev.map(f => 
        f.file === uploadFile.file 
          ? { ...f, status: 'processing', progress: 60 } 
          : f
      ));

      // メモ作成処理
      await onFileUpload(uploadFile.file);

      // ステータス更新: 完了
      setUploadFiles(prev => prev.map(f => 
        f.file === uploadFile.file 
          ? { ...f, status: 'completed', progress: 100 } 
          : f
      ));

      // 3秒後に完了したファイルを削除
      setTimeout(() => {
        setUploadFiles(prev => prev.filter(f => f.file !== uploadFile.file));
      }, 3000);

    } catch (error) {
      setUploadFiles(prev => prev.map(f => 
        f.file === uploadFile.file 
          ? { 
              ...f, 
              status: 'error', 
              progress: 0,
              error: error instanceof Error ? error.message : '処理中にエラーが発生しました'
            } 
          : f
      ));
    }
  };

  const removeFile = (file: File) => {
    setUploadFiles(prev => prev.filter(f => f.file !== file));
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragIn = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragOut = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600';
      case 'error': return 'text-red-600';
      case 'processing': return 'text-blue-600';
      case 'uploading': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error': return <AlertCircle className="h-4 w-4 text-red-600" />;
      case 'processing':
      case 'uploading':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            <h2>ファイルアップロード</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div 
            className={`
              border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
              ${dragActive 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-300 hover:border-gray-400'
              }
              ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
            onDragEnter={handleDragIn}
            onDragLeave={handleDragOut}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={!isLoading ? handleUploadClick : undefined}
          >
            <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <div className="space-y-2">
              <p className="text-lg">
                ファイルをドラッグ＆ドロップ、またはクリックしてアップロード
              </p>
              <p className="text-sm text-gray-600">
                対応形式: {supportedTypes.map(type => `.${type}`).join(', ')}
              </p>
              <p className="text-xs text-gray-500">
                最大ファイルサイズ: 10MB
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.md,.docx,.pdf"
            onChange={handleFileSelect}
            className="hidden"
            disabled={isLoading}
          />

          <div className="mt-4 flex flex-wrap gap-2">
            {supportedTypes.map(type => (
              <Badge key={type} variant="outline" className="text-xs">
                .{type}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* アップロード中のファイル一覧 */}
      {uploadFiles.length > 0 && (
        <Card>
          <CardHeader>
            <h3>アップロード状況</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {uploadFiles.map((uploadFile, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  {getFileIcon(uploadFile.file.name)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm truncate">{uploadFile.file.name}</p>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(uploadFile.status)}
                        <span className={`text-xs ${getStatusColor(uploadFile.status)}`}>
                          {uploadFile.status === 'pending' && '待機中'}
                          {uploadFile.status === 'uploading' && 'アップロード中...'}
                          {uploadFile.status === 'processing' && 'AI分析中...'}
                          {uploadFile.status === 'completed' && '完了'}
                          {uploadFile.status === 'error' && 'エラー'}
                        </span>
                        {uploadFile.status !== 'completed' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeFile(uploadFile.file)}
                            className="h-6 w-6 p-0"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    {(uploadFile.status === 'uploading' || uploadFile.status === 'processing') && (
                      <Progress value={uploadFile.progress} className="h-2" />
                    )}
                    
                    {uploadFile.error && (
                      <Alert variant="destructive" className="mt-2">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-xs">
                          {uploadFile.error}
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    <p className="text-xs text-gray-500 mt-1">
                      {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}