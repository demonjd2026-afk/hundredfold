import { FlutedGlass } from '@paper-design/shaders-react';
import { useMemo } from 'react';

/** Soft fields of colour seen through ribbed glass. The image is painted here, so nothing is downloaded. */
export default function FlutedBackdrop({ dark }: { dark: boolean }) {
  const image = useMemo(() => paint(dark), [dark]);
  return (
    <FlutedGlass
      aria-hidden="true" className="absolute! -inset-5" image={image} fit="cover"
      colorBack="#00000000" colorShadow={dark ? '#020806' : '#5d7d6c'} colorHighlight={dark ? '#cfe9da' : '#ffffff'}
      size={0.62} shape="lines" distortionShape="prism" distortion={0.62} shadows={dark ? 0.34 : 0.16} highlights={dark ? 0.05 : 0.2}
      blur={0.12} edges={0.1} grainOverlay={0.03}
    />
  );
}

function paint(dark: boolean): string {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [720, 420];
  const context = canvas.getContext('2d')!;
  context.fillStyle = dark ? '#0b1a15' : '#e6f0e8';
  context.fillRect(0, 0, 720, 420);
  const fields: [number, number, number, string][] = dark
    ? [[90, 60, 330, '#14513f'], [600, 70, 300, '#5d4513'], [430, 420, 330, '#0f4a3c'], [720, 380, 240, '#7a5a17']]
    : [[90, 60, 330, '#bfe0cd'], [600, 70, 300, '#f4dc9f'], [430, 420, 330, '#cfe8d9'], [720, 380, 240, '#eccb7c']];
  for (const [x, y, radius, colour] of fields) {
    const field = context.createRadialGradient(x, y, 0, x, y, radius);
    field.addColorStop(0, colour);
    field.addColorStop(1, `${colour}00`);
    context.fillStyle = field;
    context.fillRect(0, 0, 720, 420);
  }
  return canvas.toDataURL('image/png');
}
