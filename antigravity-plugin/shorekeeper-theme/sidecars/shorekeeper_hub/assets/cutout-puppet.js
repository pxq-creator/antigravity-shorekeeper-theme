/**
 * Hierarchical Articulated 2D Cutout Puppet Renderer
 *
 * True Live2D / After Effects cutout puppet architecture:
 *  1) Renders the clean inpainted Black Shores background independently (ZERO background warping!).
 *     Only adds subtle, realistic mirror-water reflection ripples below the horizon line.
 *  2) Computes parent-child hierarchical skeletal transforms from rig.json:
 *     - Root torso breathes & sways subtly around waist/hip anchor
 *     - Head+Hood rotates rigidly around neck pivot (ZERO facial distortion!) with follow-through lag
 *     - Left/Right Arms rotate around anatomical shoulder pivots (lifting butterfly organically)
 *     - Floating legs pendulum gently from hip pivot
 *     - Flowing starry veils, capes, and ribbons sit BEHIND the body and deform via multi-strip
 *       progressive cloth waves anchored firmly at the shoulder/neck root (zero seam separation!).
 */

(() => {
  'use strict';

  class CutoutPuppetEngine {
    constructor() {
      this.rigs = new Map();
      this.ready = false;
      this._readyPromise = null;
    }

    async loadFromBundle(bundleObj) {
      if (!bundleObj) return false;
      const promises = [];

      for (const [key, rigDef] of Object.entries(bundleObj)) {
        const entry = {
          preset: key,
          width: rigDef.width,
          height: rigDef.height,
          bgImg: null,
          parts: [],
        };

        // Load clean background
        promises.push(
          new Promise((resolve) => {
            const im = new Image();
            im.onload = () => {
              entry.bgImg = im;
              resolve();
            };
            im.onerror = () => resolve();
            im.src = rigDef.bgSrc;
          })
        );

        // Load each tight-cropped transparent RGBA joint sprite
        for (const pDef of rigDef.parts) {
          const pEntry = { ...pDef, img: null };
          entry.parts.push(pEntry);
          promises.push(
            new Promise((resolve) => {
              const im = new Image();
              im.onload = () => {
                pEntry.img = im;
                resolve();
              };
              im.onerror = () => resolve();
              im.src = pDef.src;
            })
          );
        }

        this.rigs.set(key, entry);
      }

      this._readyPromise = Promise.all(promises).then(() => {
        this.ready = true;
        return true;
      });
      return this._readyPromise;
    }

    hasRig(key) {
      const r = this.rigs.get(key);
      return Boolean(r && r.bgImg);
    }

    /**
     * Evaluate local motion transform for one joint at time t (seconds).
     * Uses closed periodic sine waves aligned to 5s / 10s so exported videos loop seamlessly!
     */
    _evalMotion(motion, t, amp) {
      const period = motion.period || 5.0;
      const omega = (Math.PI * 2) / period;
      const phase = t * omega + (motion.phase || 0);
      const s = Math.sin(phase);
      const s2 = Math.sin(phase * 2.0 + 0.5);

      const rotRad = ((motion.rotDeg || 0) * Math.PI) / 180 * s * amp;
      const dx = (motion.dxPx || 0) * s * amp;
      const dy = (motion.dyPx || 0) * (s * 0.85 + s2 * 0.15) * amp;
      const breath = 1.0 + (motion.breathScale || 0) * s * amp;

      return { rotRad, dx, dy, breath, phase };
    }

    /**
     * Draw a veil/cape/ribbon layer with progressive multi-strip cloth wave anchored strictly at its pivot root.
     * Strips near the root move 0px (zero gap at shoulder/head seam); outer tail tips ripple gracefully!
     */
    _drawClothStrips(ctx, part, t, amp, rw, rh) {
      const [bx, by, bw, bh] = part.bbox;
      const pivotX = part.pivot[0] * rw;
      const pivotY = part.pivot[1] * rh;
      const m = part.motion;
      const waveAmp = (m.waveAmp || 0) * amp;
      const waveFreq = m.waveFreq || 2.2;
      const dir = m.waveDir || 1; // -1 = extends left of pivot, +1 = extends right of pivot
      const omega = (Math.PI * 2) / (m.period || 5.0);

      if (waveAmp < 0.25 || bw < 24) {
        ctx.drawImage(part.img, bx, by, bw, bh);
        return;
      }

      const strips = 20;
      const sw = bw / strips;
      const maxSpan = Math.max(bw, 1);

      for (let i = 0; i < strips; i++) {
        const sx = i * sw;
        const nextSx = i === strips - 1 ? bw : (i + 1) * sw;
        const drawW = nextSx - sx + 0.8; // tiny 0.8px overlap prevents subpixel seams
        const cx = bx + sx + sw * 0.5;

        // Distance from attachment pivot along drape direction (0 at root -> 1 at outer tip)
        const rawDist = dir < 0 ? pivotX - cx : cx - pivotX;
        const u = Math.max(0, Math.min(1, rawDist / maxSpan));
        // Quadratic stiffness near root so seam stays 100% locked
        const bendWeight = u * u * (1.35 - 0.35 * u);

        const travel =
          Math.sin(u * waveFreq * Math.PI - t * omega * 2.0 + (m.phase || 0)) * 0.72 +
          Math.sin(u * waveFreq * 0.65 * Math.PI - t * omega + (m.phase || 0)) * 0.28;

        const dyStrip = travel * waveAmp * bendWeight;
        const dxStrip = Math.cos(u * waveFreq * Math.PI - t * omega) * waveAmp * 0.22 * bendWeight * dir;

        ctx.drawImage(
          part.img,
          sx,
          0,
          Math.min(bw - sx, sw + 1),
          bh,
          bx + sx + dxStrip,
          by + dyStrip,
          drawW,
          bh
        );
      }
    }

    /**
     * Draw clean background + subtle water reflection wave on lower mirror sea only.
     */
    _drawBackgroundWithWater(ctx, rig, t, amp, presetKey) {
      const rw = rig.width;
      const rh = rig.height;
      ctx.drawImage(rig.bgImg, 0, 0, rw, rh);

      // Add subtle mirror-sea ripple strips only on bottom water for ide & silhouette
      if (amp > 0.05 && (presetKey === 'ide' || presetKey === 'silhouette')) {
        const waterStart = Math.round(rh * (presetKey === 'ide' ? 0.78 : 0.79));
        const waterH = rh - waterStart;
        const strips = 24;
        const sh = waterH / strips;
        const omega = (Math.PI * 2) / 5.0;

        for (let i = 0; i < strips; i++) {
          const sy = waterStart + i * sh;
          const v = i / strips;
          const shiftX = Math.sin(v * 16.0 - t * omega * 2.0) * (1.4 + v * 3.2) * amp;
          ctx.drawImage(
            rig.bgImg,
            0,
            sy,
            rw,
            Math.min(rh - sy, sh + 1),
            shiftX,
            sy,
            rw,
            sh + 1
          );
        }
      }
    }

    /**
     * Render complete articulated cutout puppet scene into target 2D canvas context.
     */
    render(ctx, { key, time, W, H, scale = 1.02, offsetX = 0, offsetY = 0, alpha = 1.0, puppetAmp = 1.0, drawBg = true }) {
      const rig = this.rigs.get(key);
      if (!rig || !rig.bgImg || alpha <= 0.002) return false;

      const rw = rig.width;
      const rh = rig.height;
      const cover = Math.max(W / rw, H / rh) * scale;
      const dw = rw * cover;
      const dh = rh * cover;
      const originX = (W - dw) * 0.5 + offsetX;
      const originY = (H - dh) * 0.5 + offsetY;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(originX, originY);
      ctx.scale(cover, cover);

      // 1) Independent ghost-free background plate (ZERO character-induced distortion!)
      if (drawBg) {
        this._drawBackgroundWithWater(ctx, rig, time, puppetAmp, key);
      }

      // 2) Pre-compute root torso transform so all child joints inherit parent motion seamlessly
      const torsoPart = rig.parts.find((p) => p.id === 'body_torso');
      const torsoPivot = torsoPart ? [torsoPart.pivot[0] * rw, torsoPart.pivot[1] * rh] : [rw * 0.5, rh * 0.5];
      const torsoM = torsoPart ? this._evalMotion(torsoPart.motion, time, puppetAmp) : { rotRad: 0, dx: 0, dy: 0, breath: 1 };

      // Helper to apply torso parent transform onto ctx
      const applyTorsoParent = () => {
        ctx.translate(torsoPivot[0] + torsoM.dx, torsoPivot[1] + torsoM.dy);
        ctx.rotate(torsoM.rotRad);
        ctx.scale(1.0 + (torsoM.breath - 1.0) * 0.45, torsoM.breath);
        ctx.translate(-torsoPivot[0], -torsoPivot[1]);
      };

      // 3) Render every articulated cutout joint in exact back-to-front draw order
      for (const part of rig.parts) {
        if (!part.img) continue;
        const [bx, by, bw, bh] = part.bbox;
        const px = part.pivot[0] * rw;
        const py = part.pivot[1] * rh;

        ctx.save();
        if (part.id === 'body_torso') {
          applyTorsoParent();
          ctx.drawImage(part.img, bx, by, bw, bh);
        } else {
          // Inherit parent torso hierarchy (head, arms, legs, veils stay 100% locked to body!)
          if (part.parent === 'body_torso') {
            applyTorsoParent();
          }
          const lm = this._evalMotion(part.motion, time, puppetAmp);
          ctx.translate(px + lm.dx, py + lm.dy);
          ctx.rotate(lm.rotRad);
          ctx.translate(-px, -py);

          if (part.motion.waveAmp) {
            this._drawClothStrips(ctx, part, time, puppetAmp, rw, rh);
          } else {
            // Rigid skeletal rotation -> head/face/arms stay 100% crisp with ZERO distortion!
            ctx.drawImage(part.img, bx, by, bw, bh);
          }
        }
        ctx.restore();
      }

      ctx.restore();
      return true;
    }
  }

  window.CutoutPuppetEngine = CutoutPuppetEngine;
})();
