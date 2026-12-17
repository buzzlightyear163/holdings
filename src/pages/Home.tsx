import { Frame } from "../components/primitives";
import { Header } from "../components/Header";
import { Hero } from "../sections/Hero";
import { Buys, Cta, Faq, Footer, Payouts, Portfolio, Today, YourShare } from "../sections/Rest";

export function Home() {
  return (
    <Frame>
      <Header />
      <main>
        <Hero />
        <Today />
        <Portfolio />
        <Buys />
        <Payouts />
        <YourShare />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </Frame>
  );
}
