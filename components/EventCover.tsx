"use client";

import Image from "next/image";
import { useState } from "react";
import { z } from "zod";
import type { ActivityResponse } from "@/lib/api/dto";
import { AppIcon } from "./AppIcon";

const httpsUrl = z.url({ protocol: /^https$/ });
const coverSchema = z.object({
  url: httpsUrl,
  sourceUrl: httpsUrl,
  credit: z.string().trim().min(1),
  caption: z.string().trim().min(1),
  kind: z.enum(["photo", "poster"]),
  licenseUrl: httpsUrl.optional(),
  license: z.string().trim().min(1).optional(),
});

export function eventCover(metadata: ActivityResponse["metadata"]) {
  const result = coverSchema.safeParse(metadata?.eventCover);
  return result.success ? result.data : null;
}

export function EventCover({ src, fallbackSrc, alt, fallbackAlt, sizes }: {
  src: string | null;
  fallbackSrc?: string | null;
  alt: string;
  fallbackAlt?: string;
  sizes: string;
}) {
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const image = [src, fallbackSrc].find((url) => url && !failed.has(url));

  return (
    <div data-testid="event-cover" className="relative aspect-[8/5] overflow-hidden bg-[#d9e8df]">
      {image ? <Image
        key={image}
        src={image}
        alt={image === src ? alt : (fallbackAlt ?? alt)}
        fill
        sizes={sizes}
        unoptimized
        className="object-cover"
        onError={() => setFailed((previous) => new Set(previous).add(image))}
      /> : <div aria-hidden="true" className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#e8f3ec] to-[#c2ddcc] text-[#3c7455]">
        <AppIcon name="calendar" className="size-10" />
      </div>}
    </div>
  );
}
