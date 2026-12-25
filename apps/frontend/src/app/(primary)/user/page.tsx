import OverviewSection from "@/components/(common)/user-page/OverviewSection";

const AccountPage = () => (
  <>
    {/* On phones the reader's name and the menu already head the page. */}
    <h1 className="mb-6 text-2xl font-bold max-lg:sr-only md:text-3xl">
      আমার অ্যাকাউন্ট
    </h1>
    <OverviewSection />
  </>
);

export default AccountPage;
