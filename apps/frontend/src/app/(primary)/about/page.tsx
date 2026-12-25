import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "আমাদের সম্পর্কে" };

const AboutPage = () => {
  return (
    <section className="container py-6 md:py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-2xl font-bold md:text-3xl">আমাদের সম্পর্কে</h1>
          <p className="text-muted-foreground">
            Z-News একটি আধুনিক সংবাদমাধ্যম প্ল্যাটফর্ম যা নির্ভরযোগ্যতা, গতি
            এবং পাঠকের অভিজ্ঞতাকে অগ্রাধিকার দেয়। প্রযুক্তির সহায়তায় সংবাদ
            পরিবেশনের নতুন দিগন্ত উন্মোচনে নিয়মিত কাজ চালিয়ে যাচ্ছে।
          </p>
        </header>

        <div className="space-y-6 leading-relaxed">
          <p>
            দেশের এবং বিশ্বের গুরুত্বপূর্ণ খবর, বিশ্লেষণ, প্রযুক্তি, বিনোদন,
            খেলাধুলা এবং আরও নানা বিষয় নিয়ে কাজ করা হয়। প্রতিটি খবর নির্ভুল ও
            যাচাইকৃত তথ্যের ভিত্তিতে প্রকাশ করা হয়, যাতে পাঠকরা সঠিক তথ্য পেতে
            পারেন।
          </p>
          <p>
            দ্রুত সংবাদ পৌঁছে দেওয়ার পাশাপাশি বিষয়ভিত্তিক গভীরতর কনটেন্ট
            প্রকাশে গুরুত্ব দেওয়া হয়, যাতে কোনো বিষয় সম্পর্কে পাঠকের
            পূর্ণাঙ্গ ধারণা গঠিত হয়। পাঠকদের চাহিদা, মতামত এবং অংশগ্রহণ প্রতিটি
            পদক্ষেপে গুরুত্বপূর্ণ ভূমিকা রাখে।
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">আমাদের লক্ষ্য</h2>
          <p>
            লক্ষ্য হচ্ছে সংবাদমাধ্যমকে আরও নির্ভরযোগ্য, দ্রুত এবং
            প্রযুক্তিনির্ভর রূপ দেওয়া। এজন্য:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>দ্রুত, নির্ভুল এবং পক্ষপাতহীন সংবাদ পরিবেশন করা হয়</li>
            <li>ডিজিটাল অভিজ্ঞতাকে সহজ, ব্যবহারবান্ধব ও নিরাপদ রাখা হয়</li>
            <li>পাঠকের মতামত, আলোচনা ও অংশগ্রহণকে গুরুত্ব দেওয়া হয়</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">যোগাযোগ</h2>
          <p>
            যেকোনো মতামত, পরামর্শ বা সহযোগিতা অত্যন্ত মূল্যবান।{" "}
            <Link
              href="/contact"
              className="font-semibold underline underline-offset-4"
            >
              যোগাযোগ পাতায়
            </Link>{" "}
            বার্তা পাঠিয়ে সরাসরি দলের সাথে যুক্ত হওয়া যায়, যা সংবাদ পরিবেশনের
            মান উন্নত করতে সহায়তা করে।
          </p>
        </section>
      </div>
    </section>
  );
};

export default AboutPage;
