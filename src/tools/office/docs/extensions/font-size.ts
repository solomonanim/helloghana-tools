import { Extension } from "@tiptap/react";
import "@tiptap/extension-text-style";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    fontSize: {
      setFontSize: (size: string) => ReturnType;
      unsetFontSize: () => ReturnType;
      increaseFontSize: () => ReturnType;
      decreaseFontSize: () => ReturnType;
    };
  }
}

export const FontSizeExtensions = Extension.create({
  name: "fontSize",
  addOptions() {
    return {
      types: ["textStyle"],
    };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) {
                return {};
              }
              return {
                style: `font-size: ${attributes.fontSize}`,
              };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (fontSize: string) =>
        ({ chain }) => {
          return chain().setMark("textStyle", { fontSize }).run();
        },
      unsetFontSize:
        () =>
        ({ chain }) => {
          return chain()
            .setMark("textStyle", { fontSize: null })
            .removeEmptyTextStyle()
            .run();
        },
      increaseFontSize:
        () =>
        ({ editor, chain }) => {
          const raw = editor.getAttributes("textStyle").fontSize as string | undefined;
          const current = raw ? parseInt(raw, 10) : 16;
          const base = Number.isNaN(current) ? 16 : current;
          const next = Math.min(96, base + 1);
          return chain().setMark("textStyle", { fontSize: `${next}px` }).run();
        },
      decreaseFontSize:
        () =>
        ({ editor, chain }) => {
          const raw = editor.getAttributes("textStyle").fontSize as string | undefined;
          const current = raw ? parseInt(raw, 10) : 16;
          const base = Number.isNaN(current) ? 16 : current;
          const next = Math.max(8, base - 1);
          return chain().setMark("textStyle", { fontSize: `${next}px` }).run();
        },
    };
  },
});
