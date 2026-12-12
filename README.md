# @sailfish/blocks

Block definitions and the Blockly rendering core used by
[Sailfish Studio](https://github.com/Sailfish-Studio). This is a fork of
Scratch Blocks / Blockly, maintained as part of the Sailfish Studio monorepo
family.

## Usage

The package publishes TypeScript source; consumers (for example
`@sailfish/gui`) import it directly through Vite:

```ts
import ScratchBlocks from '@sailfish/blocks';

const workspace = ScratchBlocks.inject('blocklyDiv', {
    media: '/static/blocks-media/default/'
});
```

The horizontal block grammar is available from the `@sailfish/blocks/horizontal`
subpath.

## Media

`media/` contains the SVG icons, images, cursors and sound effects that the
renderer loads at runtime. They are served by the consumer; `@sailfish/gui`
exports them under `/static/blocks-media/<theme>/` (see its `blocks-media` Vite
plugin). `pathToMedia` / the `media` inject option must therefore end with a
slash, e.g. `/static/blocks-media/default/`.

## Development

```sh
bun install
bun run typecheck   # tsc --noEmit (strict)
bun run test        # vitest unit tests + Playwright browser smoke test
bun run lint        # oxlint
bun run build       # dist/vertical.js IIFE bundle used by the playgrounds
```

The Playwright test loads the built IIFE bundle in Chromium, injects a
workspace through the real `Blockly.inject` path and checks that blocks render,
including their SVG `<image>` fields and the media files they reference.

`tests/jsunit/` and `tests/e2e/` still contain the legacy Scratch Blocks
browser tests that were driven by mocha; they are kept for reference while they
are migrated to the new harness. `closure-library/` is a vendored third-party
dependency.

## License

GPL-3.0. See [LICENSE](LICENSE).
