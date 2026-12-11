import { Extension } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      increaseIndent: () => ReturnType;
      decreaseIndent: () => ReturnType;
      moveBlockUp: () => ReturnType;
      moveBlockDown: () => ReturnType;
    };
  }
}

const MAX_INDENT = 8;
const INDENT_STEP_PX = 36;

export const IndentExtension = Extension.create({
  name: "indent",

  addOptions() {
    return {
      types: ["paragraph", "heading"],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const raw = element.style.marginLeft;
              if (!raw) return 0;
              const px = parseInt(raw, 10);
              if (Number.isNaN(px) || px <= 0) return 0;
              return Math.min(MAX_INDENT, Math.round(px / INDENT_STEP_PX));
            },
            renderHTML: (attributes) => {
              const level = Number(attributes.indent) || 0;
              if (level <= 0) return {};
              return {
                style: `margin-left: ${level * INDENT_STEP_PX}px`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const adjustIndent =
      (delta: 1 | -1) =>
      ({ tr, state, dispatch }: { tr: any; state: any; dispatch?: (tr: any) => void }) => {
        const { from, to } = state.selection;
        let changed = false;

        state.doc.nodesBetween(from, to, (node: any, pos: number) => {
          if (this.options.types.includes(node.type.name)) {
            const current = Number(node.attrs.indent) || 0;
            const next = Math.max(0, Math.min(MAX_INDENT, current + delta));
            if (next !== current) {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                indent: next,
              });
              changed = true;
            }
          }
        });

        if (changed && dispatch) {
          dispatch(tr);
        }
        return changed;
      };

    const moveTopLevelBlock =
      (direction: -1 | 1) =>
      ({ tr, state, dispatch }: { tr: any; state: any; dispatch?: (tr: any) => void }) => {
        const { doc, selection } = state;
        const $from = selection.$from;
        if ($from.depth < 1) return false;

        const index = $from.index(0);
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= doc.childCount) return false;

        const currentNode = doc.child(index);
        const targetNode = doc.child(targetIndex);

        // Compute start positions of the two adjacent top-level blocks
        let currentStart = 0;
        for (let i = 0; i < index; i++) {
          currentStart += doc.child(i).nodeSize;
        }

        const offsetInBlock = Math.max(0, selection.from - currentStart);

        if (direction === -1) {
          const prevStart = currentStart - targetNode.nodeSize;
          tr.delete(currentStart, currentStart + currentNode.nodeSize);
          tr.insert(prevStart, currentNode);
          const newPos = Math.min(
            tr.doc.content.size,
            prevStart + Math.min(offsetInBlock, currentNode.nodeSize - 1)
          );
          tr.setSelection(TextSelection.near(tr.doc.resolve(newPos)));
        } else {
          const nextEnd = currentStart + currentNode.nodeSize + targetNode.nodeSize;
          tr.insert(nextEnd, currentNode);
          tr.delete(currentStart, currentStart + currentNode.nodeSize);
          const newBlockStart = currentStart + targetNode.nodeSize;
          const newPos = Math.min(
            tr.doc.content.size,
            newBlockStart + Math.min(offsetInBlock, currentNode.nodeSize - 1)
          );
          tr.setSelection(TextSelection.near(tr.doc.resolve(newPos)));
        }

        if (dispatch) dispatch(tr.scrollIntoView());
        return true;
      };

    return {
      increaseIndent: () => adjustIndent(1),
      decreaseIndent: () => adjustIndent(-1),
      moveBlockUp: () => moveTopLevelBlock(-1),
      moveBlockDown: () => moveTopLevelBlock(1),
    };
  },
});
