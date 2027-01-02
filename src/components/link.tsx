import NextLink from "next/link";
import type { ComponentProps } from "react";
/** A link that fetches its page when someone taps it. Next.js would fetch every page in sight ahead of time, which costs a slow phone more than it saves:
 *  the pages behind these links are made for each visitor, so what comes ahead of time can't be shown anyway. */
export default function Link(p: ComponentProps<typeof NextLink>) { return <NextLink prefetch={false} {...p} />; }
