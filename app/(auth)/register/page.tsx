import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Create an account · Book Beacon" };

export default function RegisterPage() {
  return <RegisterForm />;
}
