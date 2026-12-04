/**
 * Procedural Canvas PBR Textures for Aqualand
 */
import * as THREE from 'three';

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

export interface WorldTextures {
  grass: THREE.CanvasTexture;
  dirt: THREE.CanvasTexture;
  mudBrick: THREE.CanvasTexture;
  corrugatedRoof: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sparkSprite: THREE.CanvasTexture;
  dispose: () => void;
}

export function createWorldTextures(renderer: THREE.WebGLRenderer): WorldTextures {
  // 1. Savanna Grass
  const [grassC, gCtx] = createCanvas(256);
  gCtx.fillStyle = '#4a6b32';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = Math.random();
    gCtx.fillStyle = shade > 0.65 ? '#5b7e3c' : shade > 0.3 ? '#3c5827' : '#6c8040';
    gCtx.fillRect(x, y, 2, 4);
  }
  const grass = finalizeTexture(grassC, renderer, 28, 28, true);

  // 2. Laterite Dirt Road
  const [dirtC, dCtx] = createCanvas(256);
  dCtx.fillStyle = '#9c6b43';
  dCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    dCtx.fillStyle = Math.random() > 0.5 ? '#855633' : '#b27f54';
    dCtx.fillRect(x, y, 3, 3);
  }
  const dirt = finalizeTexture(dirtC, renderer, 4, 16, true);

  // 3. Plaster / Mud-Brick Wall
  const [brickC, bCtx] = createCanvas(256);
  bCtx.fillStyle = '#d9bea0';
  bCtx.fillRect(0, 0, 256, 256);
  bCtx.strokeStyle = 'rgba(135, 98, 66, 0.25)';
  bCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(256, y);
    bCtx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + 32);
      bCtx.stroke();
    }
  }
  for (let i = 0; i < 900; i++) {
    bCtx.fillStyle = 'rgba(110, 80, 50, 0.08)';
    bCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  const mudBrick = finalizeTexture(brickC, renderer, 2, 2, true);

  // 4. Corrugated Roof
  const [roofC, rCtx] = createCanvas(256);
  for (let x = 0; x < 256; x += 16) {
    const grad = rCtx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#6a3925');
    grad.addColorStop(0.5, '#965439');
    grad.addColorStop(1, '#582e1d');
    rCtx.fillStyle = grad;
    rCtx.fillRect(x, 0, 16, 256);
  }
  const corrugatedRoof = finalizeTexture(roofC, renderer, 3, 2, true);

  // 5. Wood Plank
  const [woodC, wCtx] = createCanvas(256);
  wCtx.fillStyle = '#785032';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = y % 64 === 0 ? '#6e472b' : '#82593a';
    wCtx.fillRect(0, y, 256, 30);
    wCtx.fillStyle = '#3b2414';
    wCtx.fillRect(0, y + 30, 256, 2);
  }
  const woodPlank = finalizeTexture(woodC, renderer, 2, 4, true);

  // 6. Concrete Pad
  const [concC, cCtx] = createCanvas(256);
  cCtx.fillStyle = '#8b9398';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    cCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    cCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  cCtx.strokeStyle = 'rgba(50,55,60,0.25)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(2, 2, 252, 252);
  const concrete = finalizeTexture(concC, renderer, 4, 4, true);

  // 7. Brushed Steel / Pipe Metal
  const [metC, mCtx] = createCanvas(256);
  mCtx.fillStyle = '#9aa8b4';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    mCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetal = finalizeTexture(metC, renderer, 2, 2, true);

  // 8. Water Ripple Pattern (linear)
  const [watC, watCtx] = createCanvas(256);
  watCtx.fillStyle = '#8080ff';
  watCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const cx = Math.random() * 256;
    const cy = Math.random() * 256;
    const r = 10 + Math.random() * 24;
    const g = watCtx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(160, 160, 255, 0.55)');
    g.addColorStop(1, 'rgba(128, 128, 255, 0)');
    watCtx.fillStyle = g;
    watCtx.beginPath();
    watCtx.arc(cx, cy, r, 0, Math.PI * 2);
    watCtx.fill();
  }
  const waterNormal = finalizeTexture(watC, renderer, 4, 18, false);

  // 9. Radial Contact Shadow
  const [shadC, sCtx] = createCanvas(128);
  const rad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  rad.addColorStop(0.6, 'rgba(0, 0, 0, 0.2)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadC);
  contactShadow.needsUpdate = true;

  // 10. Radial Glowing Spark Sprite for Flash Turbo Trails
  const [spC, spCtx] = createCanvas(64);
  const spGrad = spCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  spGrad.addColorStop(0.35, 'rgba(255, 240, 180, 0.85)');
  spGrad.addColorStop(0.7, 'rgba(125, 211, 252, 0.35)');
  spGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 64, 64);
  const sparkSprite = new THREE.CanvasTexture(spC);
  sparkSprite.colorSpace = THREE.SRGBColorSpace;
  sparkSprite.needsUpdate = true;

  return {
    grass,
    dirt,
    mudBrick,
    corrugatedRoof,
    woodPlank,
    concrete,
    brushedMetal,
    waterNormal,
    contactShadow,
    sparkSprite,
    dispose: () => {
      grass.dispose();
      dirt.dispose();
      mudBrick.dispose();
      corrugatedRoof.dispose();
      woodPlank.dispose();
      concrete.dispose();
      brushedMetal.dispose();
      waterNormal.dispose();
      contactShadow.dispose();
      sparkSprite.dispose();
    },
  };
}
