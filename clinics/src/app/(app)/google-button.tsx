/** Goes to Google's own sign-in page. We ask Google only for the email address. */
export const GoogleButton = ({ next, before }: { next?: string; before?: () => void }) => <a className="btn two gbtn" href={`/api/google${next ? `?next=${encodeURIComponent(next)}` : ""}`} onClick={() => before?.()}>Continue with Google</a>;
