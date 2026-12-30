"use client";
import type { Site } from "@/lib/types";
import { RichView } from "@/components/rich-view";
import { SiteView } from "@/components/site-view";
export const Made = ({ site, now }: { site: Site; now: number }) => !site.rich ? <SiteView site={site} slug="made" now={now} draft photoBase="/photo/" wa={false} /> : <RichView site={site} slug="made" now={now} draft photoBase="/photo/" wa={false} />;
