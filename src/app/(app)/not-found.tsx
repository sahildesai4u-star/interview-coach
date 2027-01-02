import Link from "@/components/link";
import { Front } from "@/components/front";
import { Foot, Head } from "./chrome";
export default function Missing() { return (<><Head /><main className="narrow split"><div><h1>There is no page here</h1><p>The address may be mistyped, or the page has moved.</p><p><Link className="btn" href="/">Go to the front page</Link></p></div><Front name="No such shop" up={0.05} /></main><Foot /></>); }
