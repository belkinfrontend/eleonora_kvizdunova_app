interface AvatarProps {
  src: string;
  size: number;
}

/** Decorative: the user's name is always shown next to it. */
export function Avatar({ src, size }: AvatarProps) {
  return (
    // An SVG from DiceBear; Next's image optimizer does not handle SVG.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-line bg-placeholder"
    />
  );
}
