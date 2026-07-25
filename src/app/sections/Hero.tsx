'use client';

import HeroBackground from './HeroBackground';
import HeroContent from './HeroContent';
import HeroPanels from './HeroPanels';
import HeroFloatingCards from './HeroFloatingCards';
import HeroTrustedBy from './HeroTrustedBy';
import WaveDivider from '../components/WaveDivider';

export default function Hero() {
  return (
    <section className="relative min-h-0 lg:min-h-screen flex flex-col overflow-x-clip pt-20 sm:pt-24 lg:pt-36">
      <HeroBackground />

      <div className="relative z-10 flex-1 flex items-center w-full min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full min-w-0 py-10 sm:py-16 lg:py-0">
          <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20 items-center">
            <HeroContent />
            <div className="relative w-full min-w-0 max-w-full overflow-hidden" style={{ perspective: '1200px' }}>
              <HeroPanels />
              <HeroFloatingCards />
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 w-full mt-auto pb-10 pt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border-t border-white/[0.04] pt-8">
            <HeroTrustedBy />
          </div>
        </div>
      </div>

      <WaveDivider />
    </section>
  );
}
