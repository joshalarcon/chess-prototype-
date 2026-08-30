"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await register(email, username, password);
      router.push("/play");
    } catch (err: any) {
      setError(err.message ?? "Registration failed");
    }
  }

  return (
    <main className="max-w-sm mx-auto px-6 py-24">
      <h1 className="font-display text-3xl font-semibold mb-8">Create account</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <input className="bg-white/5 border border-white/10 rounded px-3 py-2"
          type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="bg-white/5 border border-white/10 rounded px-3 py-2"
          type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <input className="bg-white/5 border border-white/10 rounded px-3 py-2"
          type="password" placeholder="Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-danger text-sm">{error}</p>}
        <button className="bg-brass text-walnut-dark font-semibold px-5 py-2 rounded hover:bg-brass-bright transition">
          Create account
        </button>
      </form>
    </main>
  );
}
