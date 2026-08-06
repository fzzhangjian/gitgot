'use client'

import { useEffect, useRef } from "react"
import Script from "next/script"

const PUBLISHER_ID = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || ""
const SLOT_IDS: Record<string, string | undefined> = {
  homepage_banner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOMEPAGE_BANNER,
  solutions_list_banner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SOLUTIONS_LIST_BANNER,
  solution_detail_banner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SOLUTION_DETAIL_BANNER,
}

export function AdSenseScript() {
  if (!PUBLISHER_ID) return null
  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${PUBLISHER_ID}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  )
}

export function AdSlot({ slot, style }: { slot: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLModElement>(null)
  const adSlot = SLOT_IDS[slot] || slot

  useEffect(() => {
    if (!PUBLISHER_ID || !adSlot) return
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({})
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("Failed to load AdSense slot", slot, error)
      }
    }
  }, [adSlot, slot])

  if (!PUBLISHER_ID || !adSlot) return null

  return (
    <ins
      ref={ref}
      className="adsbygoogle"
      style={{ display: "block", textAlign: "center", ...style }}
      data-ad-client={PUBLISHER_ID}
      data-ad-slot={adSlot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  )
}
