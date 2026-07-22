"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ApiError, useAuth } from "@/lib/auth-context";

const schema = z.object({
  email: z.string().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(values: Values) {
    setFormError(null);
    try {
      await login(values.email, values.password);
      router.replace("/dashboard");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <div className="bb-auth-card bb-reveal">
      <div className="bb-auth-card-brand">
        <span className="name">Book Beacon</span>
        <span className="tag">EVERY STORY FINDS ITS LIGHT</span>
      </div>
      <span className="bb-auth-eyebrow"><span className="d" />MEMBERS’ ENTRANCE</span>
      <h1 className="bb-h1" style={{ marginTop: 14, fontSize: "clamp(30px, 3.4vw, 38px)" }}>Welcome back.</h1>
      <p style={{ margin: "10px 0 0", fontSize: 14, fontWeight: 500, lineHeight: 1.6, color: "#75839D" }}>
        Log in to continue your reading journey — the shelf kept itself exactly as you left it.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 28 }} noValidate>
        {formError && <p className="bb-auth-err">{formError}</p>}
        <label className="bb-field">
          <span>EMAIL</span>
          <input type="email" placeholder="you@somewhere.quiet" autoComplete="email" {...register("email")} />
          {errors.email && <span className="err">{errors.email.message}</span>}
        </label>
        <label className="bb-field">
          <span>PASSWORD</span>
          <input type="password" placeholder="••••••••••" autoComplete="current-password" {...register("password")} />
          {errors.password && <span className="err">{errors.password.message}</span>}
        </label>
        <button type="submit" className="bb-auth-btn" disabled={isSubmitting}>
          {isSubmitting ? "Opening…" : "Log in"}
        </button>
        <p className="bb-auth-foot">
          New to the shelf? <Link href="/register" style={{ fontWeight: 700 }}>Create an account</Link>
        </p>
      </form>
    </div>
  );
}
