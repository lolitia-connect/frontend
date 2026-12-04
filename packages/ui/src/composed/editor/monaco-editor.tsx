"use client";

import { Editor, type Monaco, type OnMount } from "@monaco-editor/react";
import { Button } from "@workspace/ui/components/button";
import { Spinner } from "@workspace/ui/components/spinner";
import { cn } from "@workspace/ui/lib/utils";
import { EyeIcon, EyeOff, FullscreenIcon, MinimizeIcon } from "lucide-react";
import DraculaTheme from "monaco-themes/themes/Dracula.json" with {
  type: "json",
};
import { useEffect, useId, useRef, useState } from "react";

export const editorThemeColors = {
  ...DraculaTheme.colors,
  "editor.background": "#00000000",
};

export interface MonacoEditorProps {
  beforeMount?: (monaco: Monaco) => void;
  className?: string;
  description?: string;
  language?: string;
  onBlur?: (value: string | undefined) => void;
  onChange?: (value: string | undefined) => void;
  onMount?: OnMount;
  placeholder?: string;
  readOnly?: boolean;
  render?: (value?: string) => React.ReactNode;
  showLineNumbers?: boolean;
  title?: string;
  value?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function debounce<T extends (...args: any[]) => void>(func: T, delay: number) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      timeoutId = undefined;
      func(...args);
    }, delay);
  };

  debounced.cancel = () => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = undefined;
  };

  return debounced;
}

export function MonacoEditor({
  value: propValue,
  onChange,
  onBlur,
  title = "Editor Title",
  description,
  placeholder = "Start typing...",
  render,
  onMount,
  beforeMount,
  language = "markdown",
  className,
  showLineNumbers = false,
  readOnly = false,
}: MonacoEditorProps) {
  const [internalValue, setInternalValue] = useState<string | undefined>(
    propValue
  );
  const editorValueRef = useRef<string | undefined>(propValue);
  const lastPropValueRef = useRef<string | undefined>(propValue);
  const hasPendingLocalChangeRef = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);

  const fullscreenRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    // A controlled parent can briefly render its old value while the debounced
    // change callback is pending. Only react to a genuinely new prop value.
    if (propValue === lastPropValueRef.current) return;
    lastPropValueRef.current = propValue;

    if (
      hasPendingLocalChangeRef.current &&
      propValue === editorValueRef.current
    ) {
      hasPendingLocalChangeRef.current = false;
      return;
    }

    hasPendingLocalChangeRef.current = false;
    if (propValue !== editorValueRef.current) {
      editorValueRef.current = propValue;
      setInternalValue(propValue);
    }
  }, [propValue]);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const debouncedOnChange = useRef(
    debounce((newValue: string | undefined) => {
      onChangeRef.current?.(newValue);
    }, 300)
  ).current;

  useEffect(() => () => debouncedOnChange.cancel(), [debouncedOnChange]);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    if (onMount) onMount(editor, monaco);

    editor.onDidBlurEditorWidget(() => {
      if (onBlur) {
        onBlur(editor.getValue());
      }
    });
  };

  const toggleFullscreen = () => {
    const dialog = fullscreenRef.current;
    if (!dialog) return;

    if (dialog.open) {
      dialog.close();
    } else {
      dialog.showModal();
      setIsFullscreen(true);
    }
  };
  const togglePreview = () => setIsPreviewVisible(!isPreviewVisible);

  return (
    <div className="relative size-full min-h-96 min-w-0">
      <dialog
        aria-labelledby={isFullscreen ? titleId : undefined}
        className={cn(
          "absolute inset-0 m-0 flex size-full max-h-none max-w-none flex-col rounded-md border bg-transparent p-0 text-inherit",
          className,
          isFullscreen &&
            "!mt-0 fixed inset-0 h-dvh min-h-0 w-full rounded-none border-0 bg-background"
        )}
        onClose={() => setIsFullscreen(false)}
        onKeyDown={(event) => {
          if (isFullscreen && event.key === "Escape") {
            event.stopPropagation();
          }
        }}
        ref={fullscreenRef}
        role={isFullscreen ? undefined : "presentation"}
      >
        <div className="flex items-center justify-between border-b p-2">
          <div>
            <h1
              className="text-left font-medium text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              id={titleId}
            >
              {title}
            </h1>
            <p className="text-[0.8rem] text-muted">{description}</p>
          </div>

          <div className="flex items-center space-x-2">
            {render && (
              <Button
                onClick={togglePreview}
                size="icon"
                type="button"
                variant="outline"
              >
                {isPreviewVisible ? <EyeOff /> : <EyeIcon />}
              </Button>
            )}
            <Button
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={toggleFullscreen}
              size="icon"
              type="button"
              variant="outline"
            >
              {isFullscreen ? <MinimizeIcon /> : <FullscreenIcon />}
            </Button>
          </div>
        </div>

        <div className="relative flex min-h-0 min-w-0 flex-1">
          <div
            className={cn("workspace-monaco flex-1 overflow-auto p-4", {
              "w-1/2": isPreviewVisible,
            })}
          >
            <Editor
              beforeMount={(monaco: Monaco) => {
                monaco.editor.defineTheme("transparentTheme", {
                  base: DraculaTheme.base as "vs" | "vs-dark" | "hc-black",
                  inherit: DraculaTheme.inherit,
                  rules: DraculaTheme.rules,
                  colors: editorThemeColors,
                });
                if (beforeMount) {
                  beforeMount(monaco);
                }
              }}
              language={language}
              loading={<Spinner size="md" />}
              onChange={(newValue) => {
                editorValueRef.current = newValue;
                hasPendingLocalChangeRef.current = true;
                setInternalValue(newValue);
                debouncedOnChange(newValue);
              }}
              onMount={handleEditorDidMount}
              options={{
                automaticLayout: true,
                contextmenu: false,
                folding: false,
                fontSize: 14,
                formatOnPaste: true,
                formatOnType: true,
                glyphMargin: false,
                lineNumbers: showLineNumbers ? "on" : "off",
                minimap: { enabled: false },
                overviewRulerLanes: 0,
                renderLineHighlight: "none",
                scrollBeyondLastLine: false,
                scrollbar: {
                  useShadows: false,
                  vertical: "auto",
                },
                tabSize: 2,
                wordWrap: "off",
                readOnly,
              }}
              theme="transparentTheme"
              value={internalValue}
            />
            {!internalValue?.trim() && placeholder && (
              <pre
                className={cn(
                  "pointer-events-none absolute top-4 left-7 text-muted text-sm",
                  {
                    "left-16": showLineNumbers,
                  }
                )}
                style={{ userSelect: "none" }}
              >
                {placeholder}
              </pre>
            )}
          </div>
          {render && isPreviewVisible && (
            <div className="w-1/2 flex-1 overflow-auto border-l p-4">
              {render(internalValue)}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
