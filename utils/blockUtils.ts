interface Block {
  id: string;
  type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'list' | 'todo' | 'quote' | 'code' | 'table' | 'math' | 'divider' | 'toggle' | 'callout' | 'image' | 'file';
  content: any;
  metadata?: any;
}

/**
 * ブロック配列をプレーンテキストに変換
 */
export function blocksToPlainText(blocks: Block[]): string {
  if (!Array.isArray(blocks)) return '';

  return blocks
    .map(block => blockToPlainText(block))
    .filter(text => text.trim().length > 0)
    .join('\n\n');
}

/**
 * 単一ブロックをプレーンテキストに変換
 */
export function blockToPlainText(block: Block): string {
  if (!block || !block.type) return '';

  switch (block.type) {
    case 'paragraph':
    case 'heading1':
    case 'heading2':
    case 'heading3':
    case 'quote':
    case 'code':
      return typeof block.content === 'string' ? block.content : '';

    case 'list':
      if (Array.isArray(block.content)) {
        return block.content
          .map(item => `• ${typeof item === 'string' ? item : ''}`)
          .join('\n');
      }
      return '';

    case 'todo':
      if (Array.isArray(block.content)) {
        return block.content
          .map((todo: any) => {
            const checkbox = todo.completed ? '☑' : '☐';
            return `${checkbox} ${todo.text || ''}`;
          })
          .join('\n');
      }
      return '';

    case 'table':
      if (block.content && Array.isArray(block.content.rows)) {
        return block.content.rows
          .map((row: string[]) => row.join(' | '))
          .join('\n');
      }
      return '[テーブル]';

    case 'toggle':
      if (block.content && typeof block.content === 'object') {
        const title = block.content.title || '';
        const content = block.content.content || '';
        return `▶ ${title}${content ? '\n' + content : ''}`;
      }
      return '';

    case 'callout':
      if (block.content && typeof block.content === 'object') {
        const emoji = block.content.type === 'warning' ? '⚠️' : 
                     block.content.type === 'error' ? '❌' : '💡';
        return `${emoji} ${block.content.content || ''}`;
      }
      return '';

    case 'math':
      return typeof block.content === 'string' ? `[数式: ${block.content}]` : '[数式]';

    case 'divider':
      return '---';

    case 'image':
      if (block.content && typeof block.content === 'object') {
        const alt = block.content.alt || '';
        const caption = block.content.caption || '';
        return `[画像: ${alt}]${caption ? '\n' + caption : ''}`;
      }
      return '[画像]';

    case 'file':
      if (block.content && typeof block.content === 'object') {
        return `[ファイル: ${block.content.name || 'ファイル'}]`;
      }
      return '[ファイル]';

    default:
      return '';
  }
}

/**
 * メモコンテンツからプレビューテキストを生成
 */
export function generatePreviewText(content: string, maxLength: number = 120): string {
  if (!content) return '';

  try {
    // JSON形式のブロックデータかチェック
    const blocks = JSON.parse(content);
    if (Array.isArray(blocks)) {
      const plainText = blocksToPlainText(blocks);
      return plainText.length > maxLength 
        ? plainText.substring(0, maxLength) + '...' 
        : plainText;
    }
  } catch {
    // JSONでない場合は通常のテキストとして処理
  }

  // 通常のテキストの場合
  const text = content.replace(/\n+/g, ' ').trim();
  return text.length > maxLength 
    ? text.substring(0, maxLength) + '...' 
    : text;
}

/**
 * プレーンテキストを最初のブロックに変換
 */
export function plainTextToFirstBlock(text: string): Block {
  return {
    id: Date.now().toString(),
    type: 'paragraph',
    content: text
  };
}

/**
 * メモコンテンツからブロック配列を取得
 */
export function parseBlocksFromContent(content: string): Block[] {
  if (!content) {
    return [{
      id: '1',
      type: 'paragraph',
      content: ''
    }];
  }

  try {
    const blocks = JSON.parse(content);
    if (Array.isArray(blocks)) {
      return blocks;
    }
  } catch {
    // JSONでない場合は段落ブロックに変換
  }

  return [{
    id: '1',
    type: 'paragraph',
    content: content
  }];
}

/**
 * ブロック配列をJSONコンテンツに変換
 */
export function blocksToContent(blocks: Block[]): string {
  return JSON.stringify(blocks);
}