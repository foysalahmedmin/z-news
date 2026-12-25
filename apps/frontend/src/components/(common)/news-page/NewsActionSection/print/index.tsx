"use client";

import { Printer } from "lucide-react";

// Site chrome is marked `print:hidden`, so the page itself prints cleanly.
const Print = () => (
  <button
    type="button"
    onClick={() => window.print()}
    aria-label="প্রিন্ট করুন"
    title="প্রিন্ট করুন"
    className="bg-muted hidden size-10 cursor-pointer items-center justify-center rounded-md md:flex"
  >
    <Printer className="size-5" />
  </button>
);

export default Print;
