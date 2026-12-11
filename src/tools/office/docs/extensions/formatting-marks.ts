import { Extension } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    formattingMarks: {
      setFormattingMarks: (visible: boolean) => ReturnType;
      toggleFormattingMarks: () => ReturnType;
    };
  }
}

export const formattingMarksPluginKey = new PluginKey<boolean>("formattingMarks");

function createMarkWidget(symbol: string, title: string, extraClass = ""): HTMLElement {
  const span = document.createElement("span");
  span.className = `hg-fmt-mark ${extraClass}`.trim();
  span.textContent = symbol;
  span.setAttribute("aria-hidden", "true");
  span.setAttribute("title", title);
  return span;
}

function buildFormattingDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = [];

  doc.descendants((node: any, pos: number) => {
    if (node.type.name === "paragraph" || node.type.name === "heading") {
      const endPos = pos + node.nodeSize - 1;
      decorations.push(
        Decoration.widget(
          endPos,
          () => createMarkWidget("¶", "Paragraph mark", "hg-fmt-pilcrow"),
          { side: 1, key: `pilcrow-${endPos}` }
        )
      );
    } else if (node.type.name === "hardBreak") {
      decorations.push(
        Decoration.widget(
          pos,
          () => createMarkWidget("↵", "Line break", "hg-fmt-break"),
          { side: -1, key: `br-${pos}` }
        )
      );
    } else if (node.isText && node.text) {
      const text: string = node.text;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " ") {
          const markPos = pos + i;
          decorations.push(
            Decoration.widget(
              markPos,
              () => createMarkWidget("·", "Space", "hg-fmt-space"),
              { side: 1, key: `sp-${markPos}` }
            )
          );
        } else if (ch === "\t") {
          const markPos = pos + i;
          decorations.push(
            Decoration.widget(
              markPos,
              () => createMarkWidget("→", "Tab", "hg-fmt-tab"),
              { side: 1, key: `tab-${markPos}` }
            )
          );
        }
      }
    }
  });

  return DecorationSet.create(doc, decorations);
}

export const FormattingMarksExtension = Extension.create({
  name: "formattingMarks",

  addCommands() {
    return {
      setFormattingMarks:
        (visible: boolean) =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(formattingMarksPluginKey, visible);
            dispatch(tr);
          }
          return true;
        },
      toggleFormattingMarks:
        () =>
        ({ state, tr, dispatch }) => {
          const current = Boolean(formattingMarksPluginKey.getState(state));
          if (dispatch) {
            tr.setMeta(formattingMarksPluginKey, !current);
            dispatch(tr);
          }
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<boolean>({
        key: formattingMarksPluginKey,
        state: {
          init: () => false,
          apply(tr, value) {
            const meta = tr.getMeta(formattingMarksPluginKey);
            return typeof meta === "boolean" ? meta : value;
          },
        },
        props: {
          decorations(state) {
            const visible = formattingMarksPluginKey.getState(state);
            if (!visible) return DecorationSet.empty;
            return buildFormattingDecorations(state.doc);
          },
        },
      }),
    ];
  },
});
