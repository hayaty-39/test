"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";

export function BrandMark({ className }: { className?: string }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      // Seven figures in the mark: one step lands each on its neighbour.
      whileHover={reduced ? undefined : { rotate: 360 / 7 }}
      transition={{ type: "spring", stiffness: 60, damping: 14 }}
    >
      <Image src="/logo.svg" alt="" width={512} height={512} unoptimized className="h-auto w-full" />
    </motion.div>
  );
}
