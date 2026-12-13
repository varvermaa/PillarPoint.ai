import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import HowItWorks from "@/components/HowItWorks";
import GetStarted from "@/components/GetStarted";
import Footer from "@/components/Footer";

// The single landing page: one component per section, top to bottom.
export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <GetStarted />
      </main>
      <Footer />
    </>
  );
}
