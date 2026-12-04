"use client";

import Image from "next/image";
import { useState } from "react";
import { z } from "zod";
import type { ActivityResponse } from "@/lib/api/dto";
import { AppIcon } from "./AppIcon";

export const EVENT_PHOTO_CREDIT_ID = "event-photo-credit";

const httpsUrl = z.url({ protocol: /^https$/ });
const attributionSchema = z.object({
  credit: z.string().trim().min(1),
  sourceUrl: httpsUrl,
  license: z.string().trim().min(1),
  licenseUrl: httpsUrl,
  reference: z.boolean(),
});

export type EventPhotoAttribution = z.infer<typeof attributionSchema>;

export function eventPhotoAttribution(metadata: ActivityResponse["metadata"]) {
  const result = attributionSchema.safeParse(metadata?.imageAttribution);
  return result.success ? result.data : null;
}

export function EventPhoto({ src, title, attribution, sizes, className, frameClassName, caption, creditId, showAttribution = true, onError }: {
  src: string;
  title: string;
  attribution: EventPhotoAttribution;
  sizes: string;
  className?: string;
  frameClassName: string;
  caption?: string | null;
  creditId?: string;
  showAttribution?: boolean;
  onError?: () => void;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  const failed = failedSource === src;
  const linkClass = "rounded underline underline-offset-2 hover:text-[#006b36] focus-visible:outline-2 focus-visible:outline-[#008f45]";
  return (
    <figure className={className}>
      <div className={`relative bg-[#edf2ee] ${frameClassName}`}>
        {failed ? <div role="status" className="absolute inset-0 grid place-content-center justify-items-center gap-2 text-xs text-[#526a5b]"><AppIcon name="calendar" className="size-8" />사진을 불러오지 못했습니다.</div>
          : <Image src={src} alt={`${title} ${attribution.reference ? "참고 사진" : "행사 이미지"}`} fill sizes={sizes} unoptimized className="object-contain"
              onError={() => { setFailedSource(src); onError?.(); }} />}
      </div>
      {!failed && showAttribution && <figcaption id={creditId} className="scroll-mt-20 px-3 py-2 text-xs leading-5 text-[#40584a] [overflow-wrap:anywhere]">
        {caption && <span className="block text-[#526a5b]">{caption}</span>}
        <span>{attribution.reference ? "참고 사진" : "이미지"} 출처 </span>
        <a href={attribution.sourceUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>{attribution.credit}</a>
        <span> · </span>
        <a href={attribution.licenseUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>{attribution.license}</a>
      </figcaption>}
    </figure>
  );
}
