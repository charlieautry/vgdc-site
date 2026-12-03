import type { ComponentProps } from 'react';
import resized from '../data/images.json';

// Drop-in <img> that serves the WebP copies scripts/optimize-images.js makes
// for anything under /images. Pass `sizes` (how wide it shows up on screen)
// so the browser can pick the smallest copy that still looks sharp. Images
// that weren't resized (external URLs, svgs, files added while `next dev`
// is running) just render as a normal <img>.

const widthsFor = resized as Record<string, number[]>;

// srcset splits on commas and spaces, so those have to be escaped in paths
const toUrl = (path: string) => encodeURI(path).replace(/,/g, '%2C');

const decode = (src: string) => {
  try {
    return decodeURI(src);
  } catch {
    return src;
  }
};

type Props = Omit<ComponentProps<'img'>, 'src' | 'srcSet'> & { src: string };

export default function Img({ src, sizes = '100vw', alt = '', ...rest }: Props) {
  const path = decode(src);
  const widths = widthsFor[path];

  if (!widths?.length) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} {...rest} />;
  }

  const variant = (w: number) => toUrl(`/_img${path.slice('/images'.length)}.${w}.webp`);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant(widths[widths.length - 1])}
      srcSet={widths.map((w) => `${variant(w)} ${w}w`).join(', ')}
      sizes={sizes}
      alt={alt}
      {...rest}
    />
  );
}
