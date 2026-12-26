"use client";
import { CodeForm, SetUp } from "@/components/admin/second";
import { Toasts } from "@/components/admin/toast";
const go = () => { window.location.href = "/admin"; };
export default function Gate({ set, email }: { set: boolean; email: string }) {
  return (<>
    <div className={`card2 ${set ? "big" : ""}`}>
      <div><h1>{set ? "Set up your second step" : "Your code"}</h1><p className="quiet" style={{ marginTop: 8 }}>{set ? "The admin can see customers and move money, so it opens only with a code from your phone. You do this once." : `Open the authenticator app on your phone. Signed in as ${email}.`}</p></div>
      {set ? <SetUp done={go} /> : <CodeForm act="enter" yes="Open the admin" paper done={go} />}
      <form action="/auth/signout" method="post"><button className="link small">Sign in with another account</button></form>
    </div>
    <Toasts />
  </>);
}
