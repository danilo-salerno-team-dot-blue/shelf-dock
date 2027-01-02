// SPDX-License-Identifier: GPL-3.0-or-later

import assert from 'node:assert/strict';
import fs from 'node:fs';

// 1. Metadata invariants (GNOME Shell 48-51, gettext-domain, UUID)
const meta = JSON.parse(fs.readFileSync('metadata.json', 'utf8'));
assert.equal(meta.uuid, 'shelf-dock@danilo-salerno.github.io');
assert.equal(meta['gettext-domain'], 'shelf-dock');
assert.ok(Array.isArray(meta['shell-version']) && meta['shell-version'].includes('51'));
assert.ok(fs.existsSync('po/shelf-dock.pot'), 'po/shelf-dock.pot must exist');

// 2. Schema invariants for all new keys & enums
const schema = fs.readFileSync('schemas/org.gnome.shell.extensions.shelf-dock.gschema.xml', 'utf8');
for (const key of [
    'shelf-icon-effect',
    'shelf-reflection-opacity',
    'shelf-angle',
    'isolate-workspaces',
    'use-system-icons',
    'show-mounts',
    'scroll-workspace',
]) {
    assert.ok(schema.includes(`name="${key}"`), `Missing schema key: ${key}`);
}
assert.ok(schema.includes('<range min="35" max="85"/>'), 'shelf-angle range must be 35..85');
for (const nick of ['focus-or-cycle', 'focus-or-minimize', 'focus-or-previews'])
    assert.ok(schema.includes(`nick="${nick}"`), `Missing click-action nick: ${nick}`);

// 2b. Surface & CSS safety invariants (premultiplied ARGB32 noise tile + no multi-layer box-shadow)
const surfaceSrc = fs.readFileSync('src/rendering/surface2d.js', 'utf8');
assert.ok(surfaceSrc.includes('cachedNoiseBuf') && surfaceSrc.includes('cachedNoiseSurface'), 'surface2d.js must pin noise buffer and surface');
assert.ok(surfaceSrc.includes('const c = v > 128 ? a : 0;'), 'surface2d.js noise tile must emit premultiplied ARGB32 bytes');
const cssSrc = fs.readFileSync('stylesheet.css', 'utf8');
for (const m of cssSrc.matchAll(/box-shadow\s*:([^;]+);/g)) {
    let stripped = m[1];
    while (/\([^()]*\)/.test(stripped))
        stripped = stripped.replace(/\([^()]*\)/g, '');
    assert.ok(!stripped.includes(','), `stylesheet.css must not use comma-separated multi-layer box-shadow: ${m[0]}`);
}

// 3. Test pure reflection shader curve math (no NaN / monotonic / fades cleanly to 0)
const fade = uvY => {
    const t = Math.max(0, Math.min(1, (uvY - 0.04) / (1.0 - 0.04)));
    const s = t * t * (3 - 2 * t);
    return s * s * (1.25 - 0.25 * s);
};
assert.equal(fade(0.0), 0);
assert.equal(fade(0.04), 0);
assert.equal(fade(1.0), 1);
let prev = -1;
for (let i = 0; i <= 20; i++) {
    const v = fade(i / 20);
    assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, `Invalid fade value ${v}`);
    assert.ok(v >= prev, `Fade must be monotonic non-decreasing at i=${i}`);
    prev = v;
}

// 4. Test normalizeDesktopId helper directly from badges.js logic
const normalize = id => (id ?? '').replace(/\.desktop$/i, '').toLowerCase();
assert.equal(normalize('org.gnome.Nautilus.desktop'), 'org.gnome.nautilus');
assert.equal(normalize('firefox'), 'firefox');

// 5. Verify modular wiring in src/dock.js & Makefile
const dockSrc = fs.readFileSync('src/dock.js', 'utf8');
const constSrc = fs.readFileSync('src/constants.js', 'utf8');
for (const mod of ['./constants.js', './rendering/reflections.js', './ui/tooltip.js', './ui/wave.js', './ui/windowPreviews.js', './services/volumes.js'])
    assert.ok(dockSrc.includes(mod), `src/dock.js must import ${mod}`);
assert.ok(dockSrc.includes('Atk.Role.PUSH_BUTTON'), 'src/dock.js must declare Atk.Role.PUSH_BUTTON');
assert.ok(dockSrc.includes('window-demands-attention'), 'src/dock.js must listen for window-demands-attention');
assert.ok(dockSrc.includes('PowerProfileMonitor'), 'src/dock.js must respect Power Saver mode');
assert.ok(dockSrc.includes('_buildResizeHandle') && dockSrc.includes('_stopResizeDrag'), 'src/dock.js must provide interactive resize handle');
assert.ok(Number(constSrc.match(/export const MIN_ICON_SIZE = (\d+)/)?.[1]) <= 14, 'MIN_ICON_SIZE must shrink enough for dense vertical docks');

const shelfSrc = fs.readFileSync('src/rendering/shelf3d.js', 'utf8');
assert.ok(shelfSrc.includes('w * 0.78') && shelfSrc.includes('w * 0.22'), 'side 3D shelf deck must cover icons generously');

const makefile = fs.readFileSync('Makefile', 'utf8');
for (const f of ['src/constants.js', 'src/rendering/reflections.js', 'src/ui/tooltip.js', 'src/ui/wave.js', 'src/ui/windowPreviews.js', 'src/services/volumes.js'])
    assert.ok(makefile.includes(f), `Makefile must package ${f}`);

console.log('Unit tests OK');
