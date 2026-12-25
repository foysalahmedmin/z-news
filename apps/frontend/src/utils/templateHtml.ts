/**
 * The HTML of an article template. The template form stores `{ html }`; older
 * templates hold BlockNote blocks, as a list or as `{ blocks }`.
 */
export const templateToHtml = async (structure: unknown): Promise<string> => {
  const { html, blocks = structure } = (structure ?? {}) as {
    html?: unknown;
    blocks?: unknown;
  };
  if (typeof html === "string") return html;
  if (!Array.isArray(blocks) || blocks.length === 0) return "";

  const { BlockNoteEditor } = await import("@blocknote/core");
  return BlockNoteEditor.create().blocksToHTMLLossy(blocks);
};
