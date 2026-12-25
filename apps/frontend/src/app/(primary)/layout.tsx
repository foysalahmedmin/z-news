import Footer from "@/components/partials/Footer";
import Header from "@/components/partials/Header";

const CommonLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only z-[60] rounded-md px-4 py-3 focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
      >
        মূল অংশে যান
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
};

export default CommonLayout;
