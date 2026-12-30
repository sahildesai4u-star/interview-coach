"use client";
import type { Site } from "@/lib/types";
import { RichView } from "@/components/rich-view";
export const Made = ({ site, now }: { site: Site; now: number }) => <RichView site={site} slug="made" now={now} draft photoBase="/photo/" wa={false} />;
