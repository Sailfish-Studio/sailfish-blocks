import {describe, expect, it} from 'vitest';

import Blockly from '../../vertical.ts';

interface NamesInstance {
    safeName_(name: string): string;
    getName(name: string, type: string): string;
    getDistinctName(name: string, type: string): string;
    reset(): void;
}

interface GeneratorInstance {
    prefixLines(text: string, prefix: string): string;
}

interface TestBlockly {
    Names: {
        new (reservedWords?: string, variablePrefix?: string): NamesInstance;
        equals(name1: string, name2: string): boolean;
        DEVELOPER_VARIABLE_TYPE: string;
    };
    Generator: new (name: string) => GeneratorInstance;
    Colours: {overrideColours(colours: Record<string, unknown>): void; motion: {primary: string}};
}

const B = Blockly as unknown as TestBlockly;

/**
 * Migrated from the mocha `tests/jsunit/names_test.js` suite. The name
 * database is part of the generator contract (variable/procedure identifiers),
 * so the behaviour must stay identical after the TypeScript conversion.
 */
describe('Blockly.Names (migrated from names_test.js)', () => {
    it('produces safe names', () => {
        const names = new B.Names('window,door');
        expect(names.safeName_('')).toBe('unnamed');
        expect(names.safeName_('foobar')).toBe('foobar');
        expect(names.safeName_('9lives')).toBe('my_9lives');
        expect(names.safeName_('lives9')).toBe('lives9');
        expect(names.safeName_('!@#$')).toBe('____');
    });

    it('returns distinct names and reuses existing ones', () => {
        const names = new B.Names('window,door');
        expect(names.getName('Foo.bar', 'var')).toBe('Foo_bar');
        expect(names.getName('Foo.bar', 'var')).toBe('Foo_bar');
        expect(names.getName('Foo bar', 'var')).toBe('Foo_bar2');
        expect(names.getName('foo BAR', 'var')).toBe('Foo_bar2');
        expect(names.getName('Foo.bar', 'proc')).toBe('Foo_bar3');
        expect(names.getName('Foo.bar', 'proc')).toBe('Foo_bar3');
    });

    it('resets the database', () => {
        const names = new B.Names('window,door');
        expect(names.getDistinctName('Foo.bar', 'var')).toBe('Foo_bar');
        expect(names.getDistinctName('Foo.bar', 'var')).toBe('Foo_bar2');
        names.reset();
        expect(names.getDistinctName('Foo.bar', 'var')).toBe('Foo_bar');
    });

    it('compares names case-insensitively', () => {
        expect(B.Names.equals('Foo.bar', 'Foo.bar')).toBe(true);
        expect(B.Names.equals('Foo.bar', 'Foo_bar')).toBe(false);
        expect(B.Names.equals('Foo.bar', 'FOO.BAR')).toBe(true);
    });
});

describe('Blockly.Generator (migrated from generator_test.js)', () => {
    it('prefixes lines', () => {
        const generator = new B.Generator('INTERCAL');
        expect(generator.prefixLines('', '')).toBe('');
        expect(generator.prefixLines('Hello', '@')).toBe('@Hello');
        expect(generator.prefixLines('Hello\n', '12')).toBe('12Hello\n');
        expect(generator.prefixLines('Hello\nWorld\n', '***')).toBe('***Hello\n***World\n');
    });
});

describe('Blockly.Colours.overrideColours', () => {
    it('overrides category colours in place and ignores unknown keys', () => {
        const before = B.Colours.motion.primary;
        B.Colours.overrideColours({motion: {primary: '#123456'}, unknownCategory: '#ffffff'});
        expect(B.Colours.motion.primary).toBe('#123456');
        expect(B.Colours).not.toHaveProperty('unknownCategory', '#ffffff');
        B.Colours.motion.primary = before;
    });
});
