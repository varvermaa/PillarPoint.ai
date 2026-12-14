import Checks from "@/components/Checks";
import ClosingCta from "@/components/ClosingCta";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import Independence from "@/components/Independence";
import Methodology from "@/components/Methodology";
import Pricing from "@/components/Pricing";
import Problem from "@/components/Problem";
import Report from "@/components/Report";
import ScrollSpy from "@/components/ScrollSpy";
import Security from "@/components/Security";
import VendorStrip from "@/components/VendorStrip";

// The single landing page: one component per section, in DESIGN_SPEC §3 order.
export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <VendorStrip />
        <Problem />
        <Checks />
        <HowItWorks />
        <Methodology />
        <Report />
        <Independence />
        <Pricing />
        <Security />
        <Faq />
        <ClosingCta />
      </main>
      <Footer />
      <ScrollSpy />
    </>
  );
}
