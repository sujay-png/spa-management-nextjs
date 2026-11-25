import { Metadata } from "next";
import { LoginForm } from './components/login-form';

export const metadata: Metadata = {
  title: "Sign in - Spa-Management",
  description: "Sign in to manage your spa operations",
};

export default function LoginPage() {
  return <LoginForm />;
}

