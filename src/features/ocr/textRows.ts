export interface TextLineBox {
    text: string;
    frame: { left: number; top: number; right: number; bottom: number };
}

// Two lines share a row when their vertical centres are closer than half the shorter line's height.
const SAME_ROW_TOLERANCE = 0.5;

const centerOf = (line: TextLineBox): number => (line.frame.top + line.frame.bottom) / 2;

const heightOf = (line: TextLineBox): number => line.frame.bottom - line.frame.top;

const average = (values: number[]): number =>
    values.reduce((sum, value) => sum + value, 0) / values.length;

const belongsToRow = (row: TextLineBox[], line: TextLineBox): boolean => {
    const rowCenter = average(row.map(member => centerOf(member)));
    const rowHeight = average(row.map(member => heightOf(member)));
    return (
        Math.abs(centerOf(line) - rowCenter) <=
        Math.min(rowHeight, heightOf(line)) * SAME_ROW_TOLERANCE
    );
};

/**
 * Rebuilds a page's printed rows from its recognised lines. Text recognition groups text by
 * column, so a receipt's labels ("GST") and amounts ("0.60") come back as separate lines; joining
 * the lines that sit on the same row, left to right, gives back "GST 0.60". Lines without a
 * position keep their reading order.
 */
export const buildTextRows = (lines: TextLineBox[]): string[] => {
    const visibleLines = lines.filter(line => line.text.trim() !== '');
    if (visibleLines.some(line => heightOf(line) <= 0)) {
        return visibleLines.map(line => line.text.trim());
    }
    const rows: TextLineBox[][] = [];
    for (const line of [...visibleLines].sort((a, b) => centerOf(a) - centerOf(b))) {
        const currentRow = rows.at(-1);
        if (currentRow && belongsToRow(currentRow, line)) {
            currentRow.push(line);
        } else {
            rows.push([line]);
        }
    }
    return rows.map(row =>
        [...row]
            .sort((a, b) => a.frame.left - b.frame.left)
            .map(line => line.text.trim())
            .join(' '),
    );
};
