import { useRef, useEffect, useCallback } from 'react';
import { Button } from '../common/Button';

/**
 * Lightweight rich text editor using contenteditable and document.execCommand.
 * Supports bold, italic, lists, links, and images. Replaces TipTap (~330KB) with ~2KB.
 */
export const SimpleRichTextEditor = ({ value, onChange, placeholder }) => {
  const editorRef = useRef(null);
  const isInternalChange = useRef(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el || isInternalChange.current) return;
    const v = value || '';
    if (el.innerHTML !== v) {
      el.innerHTML = v;
    }
  }, [value]);

  const notifyChange = useCallback(() => {
    const html = editorRef.current?.innerHTML || '';
    isInternalChange.current = true;
    onChange(html);
    setTimeout(() => { isInternalChange.current = false; }, 0);
  }, [onChange]);

  const exec = (cmd, value = null) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
    notifyChange();
  };

  const addLink = () => {
    const url = window.prompt('Link URL:');
    if (url) exec('createLink', url);
  };

  const addImage = () => {
    const url = window.prompt('Image URL:');
    if (url) {
      const img = `<img src="${url.replace(/"/g, '&quot;')}" alt="" />`;
      exec('insertHTML', img);
    }
  };

  return (
    <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
      <div className="flex items-center gap-2 p-2 border-b border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
        <Button type="button" variant="ghost" size="sm" onClick={() => exec('bold')} title="Bold">
          <strong className="text-sm">B</strong>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => exec('italic')} title="Italic">
          <em className="text-sm">I</em>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => exec('insertUnorderedList')} title="Bullet list">
          <span className="text-sm">•</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={addLink} title="Link">
          <span className="text-sm">🔗</span>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={addImage} title="Image">
          <span className="text-sm">🖼</span>
        </Button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={notifyChange}
        onBlur={notifyChange}
        placeholder={placeholder}
        className="prose dark:prose-invert max-w-none p-4 min-h-[200px] focus:outline-none [&_img]:max-w-full [&_img]:h-auto empty:before:content-[attr(placeholder)] empty:before:text-gray-400 dark:empty:before:text-gray-500 empty:before:pointer-events-none empty:before:block"
      />
    </div>
  );
};
