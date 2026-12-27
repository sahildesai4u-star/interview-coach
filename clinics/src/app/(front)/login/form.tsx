"use client";
import { CodeForm } from "../code-form";
import { GoogleButton } from "../google-button";
export const LoginForm = ({ google }: { google: boolean }) => (<>{google && <><GoogleButton /><p className="or">or with a code by email</p></>}<CodeForm busyText="Opening your page" onDone={(go) => { location.assign(go); }} /></>);
