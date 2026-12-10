import { buildTextRows } from '~/features/ocr/textRows';
import type { TextLineBox } from '~/features/ocr/textRows';

const line = (text: string, left: number, top: number, bottom: number): TextLineBox => ({
    text,
    frame: { left, top, right: left + 100, bottom },
});

describe('buildTextRows', () => {
    it('joins a label column and an amount column back into rows', () => {
        // Recognition returns the labels as one block and the amounts as another.
        const lines = [
            line('SUBTOTAL', 10, 100, 120),
            line('GST', 10, 130, 150),
            line('TOTAL', 10, 160, 182),
            line('12.00', 300, 102, 121),
            line('0.60', 300, 129, 149),
            line('12.60', 300, 161, 181),
        ];

        expect(buildTextRows(lines)).toEqual(['SUBTOTAL 12.00', 'GST 0.60', 'TOTAL 12.60']);
    });

    it('drops empty lines', () => {
        expect(buildTextRows([line('  ', 0, 0, 10), line('MARKET', 0, 20, 30)])).toEqual([
            'MARKET',
        ]);
    });

    it('keeps reading order when lines have no position', () => {
        const lines = [line('FIRST', 0, 0, 0), line('SECOND', 0, 0, 0)];

        expect(buildTextRows(lines)).toEqual(['FIRST', 'SECOND']);
    });
});
