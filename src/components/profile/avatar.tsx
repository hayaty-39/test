import Image from "next/image";
import { ownAvatar } from "@/lib/profile/urls";

type Props = { userId: string; name: string; url: string | null; size?: number };

export function Avatar({ userId, name, url, size = 64 }: Props) {
  const src = ownAvatar(url, userId);
  const style = { width: size, height: size };

  if (!src) {
    return (
      <span
        aria-hidden
        style={style}
        className="grid shrink-0 place-items-center rounded-card bg-line text-lg text-ink-body"
      >
        {[...name.trim()][0] ?? "·"}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      style={style}
      className="shrink-0 rounded-card object-cover"
    />
  );
}
