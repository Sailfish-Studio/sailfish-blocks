import {describe, expect, it} from 'vitest';

import Blockly from '../../vertical.ts';

interface ScratchMsgsLike {
    locales: Record<string, Record<string, string>>;
    currentLocale_: string;
    setLocale(locale: string): void;
    loadLocale(locale: string): Promise<boolean>;
    translate(msgId: string, defaultMsg: string, useLocale?: string): string;
}

const ScratchMsgs = (Blockly as unknown as {ScratchMsgs: ScratchMsgsLike}).ScratchMsgs;

/**
 * The block message catalogs are split per locale: English ships in the main
 * bundle and the other 79 locales are loaded on demand by `loadLocale`, which
 * keeps ~1 MB of translations out of the editor's startup chunk.
 */
describe('ScratchMsgs locale loading', () => {
    it('ships English eagerly', () => {
        expect(ScratchMsgs.locales.en).toBeDefined();
        expect(ScratchMsgs.locales.en?.CONTROL_FOREVER).toBe('forever');
    });

    it('loads another locale on demand and then translates with it', async () => {
        expect(ScratchMsgs.locales['zh-cn']).toBeUndefined();
        expect(await ScratchMsgs.loadLocale('zh-cn')).toBe(true);
        expect(ScratchMsgs.locales['zh-cn']?.CONTROL_FOREVER).toBe('重复执行');
        // Once loaded, switching is synchronous again (what the GUI relies on).
        ScratchMsgs.setLocale('zh-cn');
        expect(ScratchMsgs.translate('MOTION_MOVESTEPS', 'move %1 steps')).toBe('移动 %1 步');
        expect(ScratchMsgs.translate('CONTROL_FOREVER', 'forever')).toBe('重复执行');
    });

    it('is idempotent and reports unknown locales', async () => {
        expect(await ScratchMsgs.loadLocale('en')).toBe(true);
        expect(await ScratchMsgs.loadLocale('de')).toBe(true);
        expect(await ScratchMsgs.loadLocale('de')).toBe(true);
        expect(await ScratchMsgs.loadLocale('xx-not-a-locale')).toBe(false);
        expect(ScratchMsgs.locales['xx-not-a-locale']).toBeUndefined();
    });

    it('falls back to the provided default for a missing message id', () => {
        ScratchMsgs.setLocale('en');
        expect(ScratchMsgs.translate('NO_SUCH_MESSAGE_ID', 'fallback')).toBe('fallback');
    });
});
