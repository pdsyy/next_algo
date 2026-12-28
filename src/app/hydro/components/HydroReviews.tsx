"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import { reviews } from "../data";
import { hydroTranslations, type HydroLanguage } from "../translations";

function Description({ text, language }: { text: string; language: HydroLanguage }) {
  const t = hydroTranslations[language].reviews;
  const [expanded, setExpanded] = useState(false);
  const [height, setHeight] = useState(0);
  const measure = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = measure.current;
    if (!el) return;
    const read = () => setHeight(Math.ceil(el.getBoundingClientRect().height));
    const resize = new ResizeObserver(read);
    resize.observe(el);
    read();
    return () => resize.disconnect();
  }, []);
  const long = height > 157;
  const open = long && expanded;
  return (
    <div className="review_description">
      <span className="hr-measure" ref={measure} aria-hidden="true">
        {text}
      </span>
      <button
        type="button"
        className="hr-text"
        disabled={!long}
        aria-expanded={long ? open : undefined}
        title={long ? (open ? t.collapse : t.expand) : undefined}
        onClick={() => setExpanded(!expanded)}
        style={{ height: open ? height : Math.min(height || 154, 154) }}
      >
        <span>{text}</span>
      </button>
      {open && (
        <button type="button" className="hr-less" onClick={() => setExpanded(false)}>
          {t.collapse}
        </button>
      )}
    </div>
  );
}
export default function HydroReviews({ language }: { language: HydroLanguage }) {
  const t = hydroTranslations[language].reviews;
  const swiper = useRef<SwiperInstance | null>(null);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      const s = swiper.current;
      if (s && !s.destroyed) s.updateAutoHeight();
    });
    container.current?.querySelectorAll(".review_item").forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, []);
  return (
    <section className="algo_feedback_block hydro-reviews" id="reviews" style = {{display:"none"}}>
      <div className="feedback_h2">
        <h2>{t.title}</h2>
        <div className="reviews_nav">
          {(["previous", "next"] as const).map((dir) => (
            <button
              type="button"
              className="nav-btn"
              aria-label={t[dir]}
              key={dir}
              onClick={() => (dir === "next" ? swiper.current?.slideNext() : swiper.current?.slidePrev())}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d={dir === "next" ? "M3 12h17m-6-6 6 6-6 6" : "M21 12H4m6-6-6 6 6 6"} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <motion.div
        className="slider-container"
        ref={container}
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45 }}
      >
        <Swiper
          loop
          autoHeight
          modules={[Pagination]}
          pagination={{ clickable: true, el: ".hydro-pagination" }}
          spaceBetween={24}
          slidesPerView={1}
          onSwiper={(s) => {
            swiper.current = s;
          }}
          breakpoints={{ 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }}
        >
          {reviews.map((review) => (
            <SwiperSlide key={review.image} className="review_item">
              <img src={review.image} alt={review.name} loading="lazy" />
              <div className="review_author">
                {review.name} <small>{review.product}</small>
              </div>
              <Description key={language} text={review.text[language]} language={language} />
            </SwiperSlide>
          ))}
          <div className="custom-pagination hydro-pagination" slot="container-end" />
        </Swiper>
      </motion.div>
      <div className="center-btn">
        <a
          href="https://t.me/+ZjmgYnV_mh9jOGMy"
          target="_blank"
          rel="noreferrer"
          className="more_reviews_button"
        >
          {t.more}
        </a>
      </div>
    </section>
  );
}
