'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

type Slide = { image: string; href: string; label: string; title: string; description: string; action: string };

export default function HeroBannerSlider({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = active % slides.length;
  const slide = slides[current];

  useEffect(() => {
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (!playing || slides.length < 2) return;
    const timer = window.setTimeout(() => setActive((current + 1) % slides.length), 5000);
    return () => window.clearTimeout(timer);
  }, [current, slides.length, playing]);

  if (!slide) return null;
  const words = slide.title.trim().split(/\s+/);
  const select = (index: number) => {
    setActive((index + slides.length) % slides.length);
  };

  return <section className="hub-banner" aria-label="Store highlights" aria-roledescription="carousel"
    onFocusCapture={event => { if (event.target.matches(':focus-visible')) setPlaying(false); }}>
    {slides.map(({ image }, index) =>
      <img key={image + index} src={image} alt="" className={index === current ? 'shown' : ''} />)}
    <div className="hub-copy" aria-live={playing ? 'off' : 'polite'}>
      <span>{slide.label}</span>
      <h1>{words.slice(0, -2).join(' ')} <em>{words.slice(-2).join(' ')}</em></h1>
      <p>{slide.description}</p>
      <Link href={slide.href}>{slide.action} <ArrowRight size={18} /></Link>
    </div>
    {slides.length > 1 && <div className="hub-controls">
      <button aria-label="Previous banner" onClick={() => select(current - 1)}><ChevronLeft size={18}/></button>
      {slides.map(({ label, image }, index) =>
        <button key={image + index} aria-label={label} aria-current={index === current} onClick={() => select(index)} />)}
      <button aria-label="Next banner" onClick={() => select(current + 1)}><ChevronRight size={18}/></button>
      <button aria-label={playing ? 'Pause banners' : 'Play banners'} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause size={15}/> : <Play size={15}/>}
      </button>
    </div>}
  </section>;
}
