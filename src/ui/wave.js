// SPDX-License-Identifier: GPL-3.0-or-later

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';

import {HOVER_PROFILES} from '../constants.js';

/**
 * Pure cosine-bell wave magnification targets for a list of rest-center entries.
 */
export function computeWaveTargets(entries, {active, cursor, slot, style, position}) {
    const profile = HOVER_PROFILES[style] ?? HOVER_PROFILES.classic;
    const maxDelta = profile.scale - 1.0;
    const waveRadius = Math.max(96, slot * 3.05);
    const count = entries.length;

    if (!active || cursor === null) {
        for (let i = 0; i < count; i++) {
            const e = entries[i];
            e.tgtScale = 1.0;
            e.tgtTx = 0;
            e.tgtTy = 0;
        }
        return;
    }

    for (let i = 0; i < count; i++) {
        const e = entries[i];
        const dist = Math.abs(cursor - e.center);
        const t = dist >= waveRadius ? 1 : dist / waveRadius;
        const factor = t >= 1 ? 0 : Math.pow(Math.cos(t * Math.PI * 0.5), 1.55);
        e.factor = factor;
        e.growth = slot * maxDelta * factor * 0.54;
    }

    for (let i = 0; i < count; i++) {
        const e = entries[i];
        const scale = 1.0 + maxDelta * e.factor;
        const lift = profile.lift * e.factor;
        let spread = 0;
        const signedDist = e.center - cursor;
        if (signedDist > 1 || signedDist < -1) {
            const dir = signedDist > 0 ? 1 : -1;
            for (let j = 0; j < count; j++) {
                if (j === i)
                    continue;
                const ej = entries[j];
                if ((dir > 0 && ej.center < e.center && ej.center >= cursor) ||
                    (dir < 0 && ej.center > e.center && ej.center <= cursor)) {
                    spread += ej.growth;
                }
            }
            spread += e.growth * 0.32;
            spread *= dir;
        }
        e.tgtScale = scale;
        e.tgtTx = position === 'bottom' ? spread : (position === 'left' ? lift : -lift);
        e.tgtTy = position === 'bottom' ? -lift : spread;
    }
}

/**
 * VSync-locked Clutter.Timeline controller for continuous dock wave magnification.
 */
export class WaveController {
    constructor(host) {
        this._host = host;
        this._active = false;
        this._timeline = null;
        this._timelineId = 0;
        this._lastTimeUs = 0;
        this._cursor = null;
        this._state = new Map();
        this._restCenters = null;
    }

    get isActive() {
        return this._active;
    }

    invalidateRestCenters() {
        this._restCenters = null;
    }

    stop() {
        if (this._timeline) {
            this._timeline.stop();
            if (this._timelineId) {
                this._timeline.disconnect(this._timelineId);
                this._timelineId = 0;
            }
            this._timeline = null;
        }
        this._lastTimeUs = 0;
    }

    reset() {
        this.stop();
        this._active = false;
        this._cursor = null;
        this._restCenters = null;
        this._state.clear();
        for (const btn of this._host.getButtons()) {
            btn.remove_all_transitions();
            btn.set_scale(1.0, 1.0);
            btn.set_translation(0, 0, 0);
        }
    }

    destroy() {
        this.stop();
        this._state.clear();
        this._restCenters = null;
    }

    _captureRestCenters(buttons) {
        const isVertical = this._host.isVertical;
        const entries = [];
        for (const btn of buttons) {
            const parent = btn.get_parent();
            if (!parent)
                continue;
            const [px, py] = parent.get_transformed_position();
            const box = btn.get_allocation_box();
            const x = px + box.x1;
            const y = py + box.y1;
            const w = box.x2 - box.x1;
            const h = box.y2 - box.y1;
            entries.push({
                btn, x, y, w, h,
                center: isVertical ? y + h * 0.5 : x + w * 0.5,
                factor: 0, growth: 0, tgtScale: 1.0, tgtTx: 0, tgtTy: 0,
            });
        }
        this._restCenters = entries;
        return entries;
    }

    _ensureTicker() {
        const actor = this._host.getActor();
        if (this._timeline || this._host.isDestroyed() || !actor)
            return;
        this._lastTimeUs = GLib.get_monotonic_time();
        this._timeline = new Clutter.Timeline({actor, duration: 1000, repeat_count: -1});
        this._timelineId = this._timeline.connect('new-frame', () => {
            if (this._host.isDestroyed() || !this._host.isEnabled()) {
                this.stop();
                return;
            }
            const nowUs = GLib.get_monotonic_time();
            const dt = Math.min(0.033, Math.max(0.001, (nowUs - this._lastTimeUs) / 1e6));
            this._lastTimeUs = nowUs;
            if (!this._step(dt))
                this.stop();
        });
        this._timeline.start();
    }

    _step(dt = 0.0083) {
        let entries = this._restCenters;
        if (!entries || entries.length === 0) {
            const buttons = this._host.getButtons();
            if (buttons.length === 0)
                return false;
            entries = this._captureRestCenters(buttons);
        }

        computeWaveTargets(entries, {
            active: this._active,
            cursor: this._cursor,
            slot: this._host.getSlotSize(),
            style: this._host.getStyle(),
            position: this._host.getPosition(),
        });

        const speed = this._active ? 22 : 16;
        const lerp = 1 - Math.exp(-speed * dt);
        const count = entries.length;
        const tooltip = this._host.getTooltip();
        let maxErr = 0;
        let tooltipEntry = null;
        let tooltipState = null;

        for (let i = 0; i < count; i++) {
            const e = entries[i];
            const btn = e.btn;
            let st = this._state.get(btn);
            if (!st) {
                st = {scale: 1.0, tx: 0, ty: 0};
                this._state.set(btn, st);
            }
            const ds = e.tgtScale - st.scale;
            const dx = e.tgtTx - st.tx;
            const dy = e.tgtTy - st.ty;
            st.scale += ds * lerp;
            st.tx += dx * lerp;
            st.ty += dy * lerp;

            const err = Math.max(Math.abs(ds), Math.abs(dx) * 0.05, Math.abs(dy) * 0.05);
            if (err > maxErr)
                maxErr = err;

            btn.set_scale(st.scale, st.scale);
            btn.set_translation(st.tx, st.ty, 0);

            if (btn === tooltip?.anchor) {
                tooltipEntry = e;
                tooltipState = st;
            }
        }

        if (tooltip?.visible && tooltipEntry && tooltipState && tooltip.hasSize)
            tooltip.positionFromRest(tooltipEntry, tooltipState);

        if (!this._active && maxErr < 0.002) {
            for (let i = 0; i < count; i++) {
                entries[i].btn.set_scale(1.0, 1.0);
                entries[i].btn.set_translation(0, 0, 0);
            }
            this._state.clear();
            this._restCenters = null;
            return false;
        }
        return true;
    }

    settle() {
        if (this._host.isDestroyed())
            return;
        this._active = false;
        this._cursor = null;
        this._ensureTicker();
    }

    applyAt(stageX, stageY) {
        if (!this._host.isEnabled() || !this._host.isAnimationsEnabled() || this._host.isDestroyed())
            return;
        const next = this._host.isVertical ? stageY : stageX;
        if (this._active && this._cursor !== null && Math.abs(next - this._cursor) < 0.25)
            return;
        this._active = true;
        this._cursor = next;
        if (!this._restCenters)
            this._captureRestCenters(this._host.getButtons());
        this._ensureTicker();
    }
}
