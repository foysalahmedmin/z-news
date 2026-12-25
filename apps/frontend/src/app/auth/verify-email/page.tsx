"use client";

import { Button } from "@/components/ui/Button";
import { emailVerification } from "@/services/auth.service";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const MESSAGES = {
  verifying: { title: "ইমেইল যাচাই করা হচ্ছে...", text: "" },
  success: {
    title: "ইমেইল যাচাই হয়েছে",
    text: "এখন অ্যাকাউন্টের সব সুবিধা ব্যবহার করতে পারবেন।",
  },
  error: {
    title: "ইমেইল যাচাই করা যায়নি",
    text: "লিংকটির মেয়াদ শেষ বা এটি ঠিক নয়।",
  },
};

const VerifyEmailPage = () => {
  const token = useSearchParams().get("token");
  const [status, setStatus] = useState<keyof typeof MESSAGES>(
    token ? "verifying" : "error",
  );

  useEffect(() => {
    if (!token) return;

    emailVerification(token)
      .then(() => setStatus("success"))
      .catch(() => setStatus("error"));
  }, [token]);

  const { title, text } = MESSAGES[status];

  return (
    <div className="space-y-5 text-center" role="status">
      <h1 className="text-2xl font-bold">{title}</h1>
      {text && <p className="text-muted-foreground">{text}</p>}
      {status !== "verifying" && (
        <Button asChild>
          <Link href="/user">আমার অ্যাকাউন্ট</Link>
        </Button>
      )}
    </div>
  );
};

export default VerifyEmailPage;
