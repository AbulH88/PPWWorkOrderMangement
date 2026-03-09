import SignInForm from "@/components/auth/SignInForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | UCQAT PPW",
  description: "Sign in to UCQAT PPW - Work Order and Project Management System",
};

export default function SignIn() {
  return <SignInForm />;
}
