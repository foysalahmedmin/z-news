import ContactForm from "@/components/(common)/contact-page/ContactForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "যোগাযোগ" };

const LINK = "underline underline-offset-4";

const ContactPage = () => {
  return (
    <section className="container py-6 md:py-10">
      <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2 md:gap-12">
        <div className="space-y-6">
          <header className="space-y-3">
            <h1 className="text-2xl font-bold md:text-3xl">যোগাযোগ</h1>
            <p className="text-muted-foreground">
              মতামত, পরামর্শ বা তথ্যের জন্য আমাদের লিখুন।
            </p>
          </header>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3">
            <dt className="text-muted-foreground">ইমেইল</dt>
            <dd>
              <a className={LINK} href="mailto:news@z-news.com">
                news@z-news.com
              </a>
            </dd>
            <dt className="text-muted-foreground">মোবাইল</dt>
            <dd>
              <a className={LINK} href="tel:+8801893044041">
                +880 1893-044041
              </a>
            </dd>
            <dt className="text-muted-foreground">ঠিকানা</dt>
            <dd>
              <a
                className={LINK}
                href="https://www.google.com/maps?q=ভিশন+২০২১+টাওয়ার,+সফটওয়্যার+টেকনোলজি+পার্ক,১০ম+তলা,+কারওয়ান+বাজার,+ঢাকা-১২১৫"
                target="_blank"
                rel="noopener noreferrer"
              >
                ভিশন ২০২১ টাওয়ার, সফটওয়্যার টেকনোলজি পার্ক, ১০ম তলা, কারওয়ান
                বাজার, ঢাকা-১২১৫
              </a>
            </dd>
            <dt className="text-muted-foreground">সময়</dt>
            <dd>প্রতিদিন সকাল ৯টা থেকে রাত ৯টা</dd>
          </dl>
        </div>

        <ContactForm />
      </div>
    </section>
  );
};

export default ContactPage;
