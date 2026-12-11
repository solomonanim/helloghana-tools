import type { Editor } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import type { ActiveModal, CopiedMarks } from "./store";

export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const platform = (navigator.platform || "").toLowerCase();
  const ua = (navigator.userAgent || "").toLowerCase();
  return platform.includes("mac") || ua.includes("mac os");
}

export function getShortcutHint(winShortcut: string, macShortcut?: string): string {
  const mac = isMacPlatform();
  if (mac) {
    if (macShortcut) return macShortcut;
    return winShortcut
      .replace(/Ctrl\+/gi, "⌘")
      .replace(/Alt\+/gi, "⌥")
      .replace(/Shift\+/gi, "⇧");
  }
  return winShortcut;
}

export interface ShortcutItem {
  label: string;
  win: string;
  mac: string;
}

export interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

export const WORD_SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: "Basic Editing",
    items: [
      { label: "Copy", win: "Ctrl+C", mac: "⌘C" },
      { label: "Cut", win: "Ctrl+X", mac: "⌘X" },
      { label: "Paste", win: "Ctrl+V", mac: "⌘V" },
      { label: "Undo", win: "Ctrl+Z", mac: "⌘Z" },
      { label: "Redo", win: "Ctrl+Y", mac: "⌘⇧Z" },
      { label: "Select All", win: "Ctrl+A", mac: "⌘A" },
      { label: "Save Document", win: "Ctrl+S", mac: "⌘S" },
      { label: "Print Document", win: "Ctrl+P", mac: "⌘P" },
      { label: "Find", win: "Ctrl+F", mac: "⌘F" },
      { label: "Find and Replace", win: "Ctrl+H", mac: "⌘H" },
      { label: "Insert Hyperlink", win: "Ctrl+K", mac: "⌘K" },
    ],
  },
  {
    title: "Text Formatting",
    items: [
      { label: "Bold", win: "Ctrl+B", mac: "⌘B" },
      { label: "Italic", win: "Ctrl+I", mac: "⌘I" },
      { label: "Underline", win: "Ctrl+U", mac: "⌘U" },
      { label: "Strikethrough", win: "Ctrl+Shift+X", mac: "⌘⇧X" },
      { label: "Increase Font Size", win: "Ctrl+Shift+> / Ctrl+]", mac: "⌘⇧> / ⌘]" },
      { label: "Decrease Font Size", win: "Ctrl+Shift+< / Ctrl+[", mac: "⌘⇧< / ⌘[" },
      { label: "Clear Character Formatting", win: "Ctrl+Space", mac: "⌘Space / Ctrl+Space" },
      { label: "Copy Formatting", win: "Ctrl+Shift+C", mac: "⌘⇧C" },
      { label: "Paste Formatting", win: "Ctrl+Shift+V", mac: "⌘⇧V" },
    ],
  },
  {
    title: "Paragraph Formatting",
    items: [
      { label: "Align Left", win: "Ctrl+L", mac: "⌘L" },
      { label: "Center Align", win: "Ctrl+E", mac: "⌘E" },
      { label: "Align Right", win: "Ctrl+R", mac: "⌘R" },
      { label: "Justify", win: "Ctrl+J", mac: "⌘J" },
      { label: "Single Line Spacing", win: "Ctrl+1", mac: "⌘1" },
      { label: "Double Line Spacing", win: "Ctrl+2", mac: "⌘2" },
      { label: "1.5 Line Spacing", win: "Ctrl+5", mac: "⌘5" },
      { label: "Increase Indent", win: "Ctrl+M", mac: "⌘M" },
      { label: "Decrease Indent", win: "Ctrl+Shift+M", mac: "⌘⇧M" },
    ],
  },
  {
    title: "Headings & Structure",
    items: [
      { label: "Heading 1", win: "Ctrl+Alt+1", mac: "⌘⌥1" },
      { label: "Heading 2", win: "Ctrl+Alt+2", mac: "⌘⌥2" },
      { label: "Heading 3", win: "Ctrl+Alt+3", mac: "⌘⌥3" },
      { label: "Normal Text", win: "Ctrl+Shift+N", mac: "⌘⇧N" },
      { label: "Insert Page Break", win: "Ctrl+Enter", mac: "⌘Enter" },
      { label: "Insert Line Break", win: "Shift+Enter", mac: "⇧Enter" },
      { label: "Go to Document Start", win: "Ctrl+Home", mac: "⌘Home" },
      { label: "Go to Document End", win: "Ctrl+End", mac: "⌘End" },
    ],
  },
  {
    title: "Lists & Indentation",
    items: [
      { label: "Bulleted List", win: "Ctrl+Shift+L", mac: "⌘⇧L" },
      { label: "Increase List Indentation", win: "Tab", mac: "Tab" },
      { label: "Decrease List Indentation", win: "Shift+Tab", mac: "⇧Tab" },
      { label: "Move Paragraph Up", win: "Alt+Shift+↑", mac: "⌥⇧↑" },
      { label: "Move Paragraph Down", win: "Alt+Shift+↓", mac: "⌥⇧↓" },
    ],
  },
  {
    title: "Navigation & Selection",
    items: [
      { label: "Move One Word Left", win: "Ctrl+←", mac: "⌘←" },
      { label: "Move One Word Right", win: "Ctrl+→", mac: "⌘→" },
      { label: "Previous Paragraph", win: "Ctrl+↑", mac: "⌘↑" },
      { label: "Next Paragraph", win: "Ctrl+↓", mac: "⌘↓" },
      { label: "Select Previous Word", win: "Ctrl+Shift+←", mac: "⌘⇧←" },
      { label: "Select Next Word", win: "Ctrl+Shift+→", mac: "⌘⇧→" },
      { label: "Beginning / End of Line", win: "Home / End", mac: "Home / End" },
      { label: "Extend Text Selection", win: "Shift+Arrow Keys", mac: "⇧Arrow Keys" },
    ],
  },
  {
    title: "Tables & Tools",
    items: [
      { label: "Next Table Cell (or New Row)", win: "Tab", mac: "Tab" },
      { label: "Previous Table Cell", win: "Shift+Tab", mac: "⇧Tab" },
      { label: "Show/Hide Formatting Marks", win: "Ctrl+Shift+8", mac: "⌘⇧8" },
      { label: "Keyboard Shortcuts Help", win: "Ctrl+/", mac: "⌘/" },
      { label: "Search Menus", win: "Alt+/", mac: "⌥/" },
      { label: "Close Menus & Dialogs", win: "Esc", mac: "Esc" },
    ],
  },
];

export function copyEditorFormatting(editor: Editor): CopiedMarks {
  return {
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    underline: editor.isActive("underline"),
    strike: editor.isActive("strike"),
    color: editor.getAttributes("textStyle").color,
    highlight: editor.getAttributes("highlight").color,
    fontFamily: editor.getAttributes("textStyle").fontFamily,
    fontSize: editor.getAttributes("textStyle").fontSize,
  };
}

export function pasteEditorFormatting(editor: Editor, marks: CopiedMarks): void {
  const chain = editor.chain().focus().unsetAllMarks();
  if (marks.bold) chain.setBold();
  if (marks.italic) chain.setItalic();
  if (marks.underline) chain.setUnderline();
  if (marks.strike) chain.setStrike();
  if (marks.color) chain.setColor(marks.color);
  if (marks.highlight) chain.setHighlight({ color: marks.highlight });
  if (marks.fontFamily) chain.setFontFamily(marks.fontFamily);
  if (marks.fontSize) chain.setFontSize(marks.fontSize);
  chain.run();
}

function isWordChar(ch: string): boolean {
  return /[\p{L}\p{N}_]/u.test(ch);
}

function findWordBoundary(editor: Editor, direction: -1 | 1): number {
  const { state } = editor;
  const { doc, selection } = state;
  const head = selection.head;

  if (direction === -1) {
    if (head <= 1) return 1;
    const textBefore = doc.textBetween(0, head, "\n", "\n");
    let i = textBefore.length - 1;
    // Skip trailing whitespace/newlines
    while (i >= 0 && /\s/.test(textBefore[i])) i--;
    if (i < 0) return 1;
    // If punctuation, step over one punctuation run; if word char, step over word chars
    if (isWordChar(textBefore[i])) {
      while (i >= 0 && isWordChar(textBefore[i])) i--;
    } else {
      while (i >= 0 && !isWordChar(textBefore[i]) && !/\s/.test(textBefore[i])) i--;
    }
    const targetOffset = i + 1;
    const delta = textBefore.length - targetOffset;
    return Math.max(1, head - delta);
  }

  const maxPos = doc.content.size;
  if (head >= maxPos) return maxPos;
  const textAfter = doc.textBetween(head, maxPos, "\n", "\n");
  let i = 0;
  if (i < textAfter.length && isWordChar(textAfter[i])) {
    while (i < textAfter.length && isWordChar(textAfter[i])) i++;
  } else if (i < textAfter.length && !/\s/.test(textAfter[i])) {
    while (i < textAfter.length && !isWordChar(textAfter[i]) && !/\s/.test(textAfter[i])) i++;
  }
  while (i < textAfter.length && /\s/.test(textAfter[i])) i++;
  return Math.min(maxPos, head + i);
}

function moveWord(editor: Editor, direction: -1 | 1, extendSelection: boolean): boolean {
  const { state, view } = editor;
  const newHead = findWordBoundary(editor, direction);
  const clamped = Math.max(0, Math.min(state.doc.content.size, newHead));
  const anchor = extendSelection ? state.selection.anchor : clamped;
  const tr = state.tr.setSelection(TextSelection.near(state.doc.resolve(clamped)));
  if (extendSelection) {
    tr.setSelection(TextSelection.create(state.doc, anchor, clamped));
  }
  view.dispatch(tr.scrollIntoView());
  return true;
}

function moveParagraph(editor: Editor, direction: -1 | 1, extendSelection: boolean): boolean {
  const { state, view } = editor;
  const { doc, selection } = state;
  const blockStarts: number[] = [];

  doc.descendants((node, pos) => {
    if (node.isTextblock) {
      blockStarts.push(pos + 1);
      return false;
    }
    return true;
  });

  if (blockStarts.length === 0) return false;
  const head = selection.head;
  let targetPos = head;

  if (direction === -1) {
    // Find current block start or previous block start
    const prevOrCurrent = [...blockStarts].reverse().find((p) => p < head);
    targetPos = prevOrCurrent ?? blockStarts[0];
  } else {
    const next = blockStarts.find((p) => p > head);
    targetPos = next ?? doc.content.size - 1;
  }

  const clamped = Math.max(0, Math.min(doc.content.size, targetPos));
  const tr = extendSelection
    ? state.tr.setSelection(TextSelection.create(doc, selection.anchor, clamped))
    : state.tr.setSelection(TextSelection.near(doc.resolve(clamped)));
  view.dispatch(tr.scrollIntoView());
  return true;
}

function moveToLineBoundary(editor: Editor, direction: -1 | 1, extendSelection: boolean): boolean {
  if (typeof window !== "undefined") {
    const sel = window.getSelection() as (Selection & {
      modify?: (alter: string, direction: string, granularity: string) => void;
    }) | null;
    if (sel && typeof sel.modify === "function") {
      sel.modify(
        extendSelection ? "extend" : "move",
        direction === -1 ? "backward" : "forward",
        "lineboundary"
      );
      return true;
    }
  }
  const { state, view } = editor;
  const $head = state.selection.$head;
  const target = direction === -1 ? $head.start() : $head.end();
  const tr = extendSelection
    ? state.tr.setSelection(TextSelection.create(state.doc, state.selection.anchor, target))
    : state.tr.setSelection(TextSelection.create(state.doc, target));
  view.dispatch(tr.scrollIntoView());
  return true;
}

export interface WordShortcutContext {
  editor: Editor;
  copiedMarks: CopiedMarks | null;
  setCopiedMarks: (marks: CopiedMarks | null) => void;
  setActiveModal: (modal: ActiveModal) => void;
  activeModal: ActiveModal;
  setPendingSelection: (sel: { from: number; to: number } | null) => void;
  onSaveDocument: () => void;
  onPrintDocument: () => void;
  onToggleFormattingMarks: () => void;
}

export function handleWordEditorKeyDown(
  event: KeyboardEvent,
  ctx: WordShortcutContext
): boolean {
  const { editor } = ctx;
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT")
  ) {
    return false;
  }

  const mac = isMacPlatform();
  const mod = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  const anyMod = event.metaKey || event.ctrlKey;
  const alt = event.altKey;
  const shift = event.shiftKey;
  const key = event.key.toLowerCase();
  const code = event.code;

  // Escape: close active modal
  if (key === "escape") {
    if (ctx.activeModal) {
      event.preventDefault();
      event.stopPropagation();
      ctx.setActiveModal(null);
      editor.commands.focus();
      return true;
    }
    return false;
  }

  // Alt + / : Menu search (existing)
  if (alt && !anyMod && !shift && (key === "/" || code === "Slash")) {
    event.preventDefault();
    event.stopPropagation();
    ctx.setActiveModal("menuSearch");
    return true;
  }

  // Alt + Shift + Up / Down : Move Paragraph Up / Down
  if (alt && shift && !anyMod) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      return editor.commands.moveBlockUp();
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      return editor.commands.moveBlockDown();
    }
  }

  // Tab / Shift+Tab : Table navigation, List indentation, or Paragraph indentation
  if (key === "tab" && !anyMod && !alt) {
    if (editor.isActive("table")) {
      event.preventDefault();
      event.stopPropagation();
      if (shift) {
        return editor.chain().focus().goToPreviousCell().run();
      }
      const moved = editor.chain().focus().goToNextCell().run();
      if (!moved) {
        return editor.chain().focus().addRowAfter().goToNextCell().run();
      }
      return true;
    }
    if (editor.isActive("listItem") || editor.isActive("taskItem")) {
      event.preventDefault();
      event.stopPropagation();
      const itemType = editor.isActive("taskItem") ? "taskItem" : "listItem";
      return shift
        ? editor.chain().focus().liftListItem(itemType).run()
        : editor.chain().focus().sinkListItem(itemType).run();
    }
    event.preventDefault();
    event.stopPropagation();
    return shift
      ? editor.chain().focus().decreaseIndent().run()
      : editor.chain().focus().increaseIndent().run();
  }

  // Home / End (without Mod/Alt) : Beginning / End of Line
  if (!anyMod && !alt && (event.key === "Home" || event.key === "End")) {
    event.preventDefault();
    event.stopPropagation();
    return moveToLineBoundary(editor, event.key === "Home" ? -1 : 1, shift);
  }

  // Mod + Alt + 1 / 2 / 3 : Headings 1, 2, 3
  if (mod && alt && !shift) {
    if (code === "Digit1" || key === "1") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setHeading({ level: 1 }).run();
    }
    if (code === "Digit2" || key === "2") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setHeading({ level: 2 }).run();
    }
    if (code === "Digit3" || key === "3") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setHeading({ level: 3 }).run();
    }
    if (key === "m" || code === "KeyM") {
      event.preventDefault();
      event.stopPropagation();
      ctx.setActiveModal("comment");
      return true;
    }
  }

  // Clear Character Formatting: Ctrl/Cmd + Space (also allow Ctrl+Space on macOS since Cmd+Space is Spotlight)
  if ((mod || (mac && event.ctrlKey && !event.metaKey)) && !alt && !shift && (code === "Space" || event.key === " ")) {
    event.preventDefault();
    event.stopPropagation();
    return editor.chain().focus().unsetAllMarks().run();
  }

  if (!mod || alt) return false;

  // Mod + Shift shortcuts
  if (shift) {
    if (key === "z" || code === "KeyZ") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().redo().run();
    }
    if (key === "x" || code === "KeyX") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().toggleStrike().run();
    }
    if (key === ">" || (code === "Period" && shift)) {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().increaseFontSize().run();
    }
    if (key === "<" || (code === "Comma" && shift)) {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().decreaseFontSize().run();
    }
    if (key === "c" || code === "KeyC") {
      event.preventDefault();
      event.stopPropagation();
      ctx.setCopiedMarks(copyEditorFormatting(editor));
      return true;
    }
    if (key === "v" || code === "KeyV") {
      event.preventDefault();
      event.stopPropagation();
      if (ctx.copiedMarks) {
        pasteEditorFormatting(editor, ctx.copiedMarks);
        ctx.setCopiedMarks(null);
      }
      return true;
    }
    if (key === "m" || code === "KeyM") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().decreaseIndent().run();
    }
    if (key === "n" || code === "KeyN") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setParagraph().run();
    }
    if (key === "l" || code === "KeyL") {
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().toggleBulletList().run();
    }
    if (key === "8" || key === "*" || code === "Digit8") {
      event.preventDefault();
      event.stopPropagation();
      ctx.onToggleFormattingMarks();
      return true;
    }
    if (key === "h" || code === "KeyH") {
      event.preventDefault();
      event.stopPropagation();
      ctx.setActiveModal("find");
      return true;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      event.stopPropagation();
      return moveWord(editor, -1, true);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      return moveWord(editor, 1, true);
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      return moveParagraph(editor, -1, true);
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      return moveParagraph(editor, 1, true);
    }
    return false;
  }

  // Mod (no Shift, no Alt) shortcuts
  switch (key) {
    case "z":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().undo().run();
    case "y":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().redo().run();
    case "s":
      event.preventDefault();
      event.stopPropagation();
      ctx.onSaveDocument();
      return true;
    case "p":
      event.preventDefault();
      event.stopPropagation();
      ctx.onPrintDocument();
      return true;
    case "f":
    case "h":
      event.preventDefault();
      event.stopPropagation();
      ctx.setActiveModal("find");
      return true;
    case "k": {
      event.preventDefault();
      event.stopPropagation();
      const sel = editor.state.selection;
      ctx.setPendingSelection({ from: sel.from, to: sel.to });
      ctx.setActiveModal("link");
      return true;
    }
    case "b":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().toggleBold().run();
    case "i":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().toggleItalic().run();
    case "u":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().toggleUnderline().run();
    case "]":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().increaseFontSize().run();
    case "[":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().decreaseFontSize().run();
    case "l":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setTextAlign("left").run();
    case "e":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setTextAlign("center").run();
    case "r":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setTextAlign("right").run();
    case "j":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setTextAlign("justify").run();
    case "1":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setLineHeight("1").run();
    case "2":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setLineHeight("2").run();
    case "5":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().setLineHeight("1.5").run();
    case "m":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().increaseIndent().run();
    case "/":
      event.preventDefault();
      event.stopPropagation();
      ctx.setActiveModal(ctx.activeModal === "shortcuts" ? null : "shortcuts");
      return true;
    case "\\":
      event.preventDefault();
      event.stopPropagation();
      return editor.chain().focus().unsetAllMarks().run();
    case "enter":
      event.preventDefault();
      event.stopPropagation();
      return editor
        .chain()
        .focus()
        .insertContent('<hr style="page-break-after: always; border-top: 2px dashed #93c5fd;" /><p></p>')
        .run();
    default:
      break;
  }

  if (event.key === "Home") {
    event.preventDefault();
    event.stopPropagation();
    return editor.commands.focus("start");
  }
  if (event.key === "End") {
    event.preventDefault();
    event.stopPropagation();
    return editor.commands.focus("end");
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    event.stopPropagation();
    return moveWord(editor, -1, false);
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    event.stopPropagation();
    return moveWord(editor, 1, false);
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    event.stopPropagation();
    return moveParagraph(editor, -1, false);
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    event.stopPropagation();
    return moveParagraph(editor, 1, false);
  }

  return false;
}
