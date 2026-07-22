"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ApiError, useAuth } from "@/lib/auth-context";

const schema = z.object({
  name: z.string().min(1, "What should we call you?"),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(8, "At least 8 characters."),
});
type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const { register: registerUser } = useAuth();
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
      await registerUser(values.email, values.password, values.name);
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
      <span className="bb-auth-eyebrow"><span className="d" />OPEN AN ACCOUNT</span>
      <h1 className="bb-h1" style={{ marginTop: 14, fontSize: "clamp(30px, 3.4vw, 38px)" }}>Start your shelf.</h1>
      <p style={{ margin: "10px 0 0", fontSize: 14, fontWeight: 500, lineHeight: 1.6, color: "#75839D" }}>
        A quiet home for every book you own, mean to read, and can’t stop thinking about.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 28 }} noValidate>
        {formError && <p className="bb-auth-err">{formError}</p>}
        <label className="bb-field">
          <span>NAME</span>
          <input type="text" placeholder="Reader" autoComplete="name" {...register("name")} />
          {errors.name && <span className="err">{errors.name.message}</span>}
        </label>
        <label className="bb-field">
          <span>EMAIL</span>
          <input type="email" placeholder="you@somewhere.quiet" autoComplete="email" {...register("email")} />
          {errors.email && <span className="err">{errors.email.message}</span>}
        </label>
        <label className="bb-field">
          <span>PASSWORD</span>
          <input type="password" placeholder="••••••••••" autoComplete="new-password" {...register("password")} />
          {errors.password && <span className="err">{errors.password.message}</span>}
        </label>
        <button type="submit" className="bb-auth-btn" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create account"}
        </button>
        <p className="bb-auth-foot">
          Already have a shelf? <Link href="/login" style={{ fontWeight: 700 }}>Log in</Link>
        </p>
      </form>
    </div>
  );
}
