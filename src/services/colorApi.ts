import axios from 'axios';
import { ColorHarmonyItem } from '../types/dressing';

export type HarmonyMode = 'analogic' | 'monochrome' | 'complement' | 'triad';

export async function fetchColorScheme(
  hex: string,
  mode: HarmonyMode = 'analogic',
  count = 5
): Promise<ColorHarmonyItem[]> {
  const cleanHex = hex.replace('#', '').toUpperCase();
  try {
    const res = await axios.get('https://www.thecolorapi.com/scheme', {
      params: { hex: cleanHex, mode, count },
      timeout: 8000
    });
    const colors = Array.isArray(res.data?.colors) ? res.data.colors : [];
    return colors.map((c: { hex?: { value?: string }; name?: { value?: string } }) => ({
      hex: c.hex?.value ?? `#${cleanHex}`,
      name: c.name?.value ?? 'Teinte harmonisée'
    }));
  } catch {
    return [
      { hex: '#FAF7F2', name: 'Ivory Whisper' },
      { hex: '#EFE3CE', name: 'Vanilla Cream' },
      { hex: '#C8B39A', name: 'Sandy Beige' },
      { hex: '#9A8472', name: 'Warm Taupe' },
      { hex: '#3B322C', name: 'Moka Profond' }
    ];
  }
}

export function extractDominantHexFromImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve('#C8B39A');
        canvas.width = 24;
        canvas.height = 24;
        ctx.drawImage(img, 0, 0, 24, 24);
        const pixels = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let total = 0;

        for (let i = 0; i < pixels.length; i += 4) {
          const alpha = pixels[i + 3];
          if (alpha < 120) continue;
          if (pixels[i] > 242 && pixels[i + 1] > 242 && pixels[i + 2] > 242) continue;
          r += pixels[i];
          g += pixels[i + 1];
          b += pixels[i + 2];
          total++;
        }

        if (total === 0) return resolve('#C8B39A');
        const toHex = (n: number) => Math.round(n / total).toString(16).padStart(2, '0');
        resolve(`#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase());
      } catch {
        resolve('#C8B39A');
      }
    };
    img.onerror = () => resolve('#C8B39A');
    img.src = dataUrl;
  });
}

export function hexDistance(hexA: string, hexB: string): number {
  const parse = (h: string) => {
    const c = h.replace('#', '');
    return [
      parseInt(c.slice(0, 2), 16) || 0,
      parseInt(c.slice(2, 4), 16) || 0,
      parseInt(c.slice(4, 6), 16) || 0
    ];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}
