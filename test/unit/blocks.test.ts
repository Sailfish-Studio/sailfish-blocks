import {describe, expect, it} from 'vitest';

import Blockly from '../../vertical.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

interface JsonInitArgs {
    type?: string;
    src?: string;
    width?: number;
    height?: number;
}

interface CapturedJsonInit {
    args0?: JsonInitArgs[];
}

interface BlockDefinition {
    init?: (this: FakeBlock) => void;
}

interface FakeBlock {
    workspace: {options: {pathToMedia: string}};
    jsonInit: (json: CapturedJsonInit) => void;
}

interface FieldImageLike {
    imageElement_: SVGImageElement | null;
    sourceBlock_: unknown;
    setValue: (src: string | null) => void;
}

interface TestBlockly {
    Blocks: Record<string, BlockDefinition>;
    Msg: Record<string, string>;
    FieldImage: new (src: string, width: number, height: number, alt?: string) => FieldImageLike;
    Options: new (options: Record<string, unknown>) => {pathToMedia: string};
}

// The legacy core modules are plain JS during the incremental migration, so the
// test narrows the namespace to the small surface under test instead of using
// `any`.
const B = Blockly as unknown as TestBlockly;

/**
 * Block definitions declare their inputs via `this.jsonInit({...})`. Calling
 * `init` with a fake `this` captures that JSON without touching the DOM.
 */
const captureJsonInit = (definition: BlockDefinition): CapturedJsonInit => {
    let captured: CapturedJsonInit = {};
    const fakeBlock: FakeBlock = {
        workspace: {options: {pathToMedia: 'https://example.test/media/'}},
        jsonInit: (json: CapturedJsonInit) => {
            captured = json;
        }
    };
    definition.init?.call(fakeBlock);
    return captured;
};

describe('vertical blocks bundle', () => {
    it('registers the core Scratch block opcodes without changing them', () => {
        // Opcodes are part of the public contract with @sailfish/vm: they are
        // serialized into every project, so a typo here breaks existing files.
        expect(Object.keys(B.Blocks)).toEqual(expect.arrayContaining([
            'motion_movesteps',
            'motion_turnright',
            'event_whenflagclicked',
            'control_repeat',
            'looks_say',
            'operator_add',
            'data_setvariableto',
            'procedures_definition'
        ]));
    });

    it('keeps the English message strings used by the block definitions', () => {
        expect(B.Msg.MOTION_MOVESTEPS).toBe('move %1 steps');
        expect(B.Msg.EVENT_WHENFLAGCLICKED).toBe('when %1 clicked');
        expect(B.Msg.CONTROL_REPEAT).toBe('repeat %1');
    });

    it('uses the injected media option as the block media path', () => {
        const options = new B.Options({media: '/static/blocks-media/default/'});
        expect(options.pathToMedia).toBe('/static/blocks-media/default/');
    });

    it('resolves image sources inside block definitions against the block workspace', () => {
        const turnRight = B.Blocks['motion_turnright'];
        expect(turnRight).toBeDefined();
        const image = captureJsonInit(turnRight!).args0?.find(arg => arg.type === 'field_image');
        expect(image).toBeDefined();
        expect(image?.src).toBe('https://example.test/media/rotate-right.svg');
    });

    it('resolves the flag icon of the event hat block against the block workspace', () => {
        const whenFlag = B.Blocks['event_whenflagclicked'];
        const image = captureJsonInit(whenFlag!).args0?.find(arg => arg.type === 'field_image');
        expect(image?.src).toBe('https://example.test/media/green-flag.svg');
    });
});

describe('FieldImage', () => {
    it('writes the source to both href and xlink:href', () => {
        const field = new B.FieldImage('/media/rotate-right.svg', 24, 24);
        field.imageElement_ = document.createElementNS(SVG_NS, 'image') as SVGImageElement;
        field.setValue('/media/rotate-right.svg');

        expect(field.imageElement_?.getAttribute('href')).toBe('/media/rotate-right.svg');
        expect(field.imageElement_?.getAttributeNS(XLINK_NS, 'href'))
            .toBe('/media/rotate-right.svg');
    });

    it('resolves the media:// protocol against the block workspace', () => {
        const field = new B.FieldImage('media://rotate-right.svg', 24, 24);
        field.imageElement_ = document.createElementNS(SVG_NS, 'image') as SVGImageElement;
        field.sourceBlock_ = {
            workspace: {options: {pathToMedia: '/static/blocks-media/default/'}}
        };
        field.setValue('media://rotate-right.svg');

        expect(field.imageElement_?.getAttribute('href'))
            .toBe('/static/blocks-media/default/rotate-right.svg');
    });
});
