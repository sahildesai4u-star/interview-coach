"use client";
import { CodeForm } from "../code-form";
export const LoginForm = () => <CodeForm busyText="Opening your page" onDone={(admin) => { location.assign(admin ? "/desk" : "/my"); }} />;
