import SignUpForm from "@/components/auth/SignUpForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign Up | UCQAT PPW",
  description: "Create a new account on UCQAT PPW - Work Order and Project Management System",
};

export default function SignUp() {
  return <SignUpForm />;
}
