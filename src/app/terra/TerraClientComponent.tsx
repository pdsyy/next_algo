"use client"
import React, {useCallback, useEffect, useRef, useState} from 'react';

import TradeWorkflowVisual from "@/app/aero/components/Tradeworkflowvisual/TradeWorkflowVisual"

import PopupBot from "@/components/PopupBot";

import {Pagination} from "swiper/modules";
import AeroTrackRecord from "@/app/aero/components/AeroTrackRecord/AeroTrackRecord"
import {AnimatePresence, HTMLMotionProps, motion} from "framer-motion";
import bar_chart from "./images/bar_chart.svg"
import stack_line from "./images/stack-line.svg"
import flashlight_line1 from "./images/flashlight-line.svg"
import shield_check_line from "./images/shield-check-line.svg"
import parameters_icon1 from "./images/parameters_icon1.svg"
import parameters_icon2 from "./images/parameters_icon2.svg"
import parameters_icon3 from "./images/parameters_icon3.svg"
import parameters_icon4 from "./images/parameters_icon4.svg"
import parameters_icon5 from "./images/parameters_icon5.svg"
import parameters_icon6 from "./images/parameters_icon6.svg"
import settings_line from "./images/settings-4-line.svg"
import {useLanguage} from "@/context/LanguageProvider";
import CalculatorSectionAero from "@/components/CalculatorSectionAero";
import {useThxContext} from "@/context/ThxContext";
import AddToCartButton from "@/components/cartPopup/AddToCartButton";
import {TERRA_PRICE_USD} from "@/lib/tribute-products";
import EarthFooter from "@/app/aero/components/EarthFooter";
import {useScroll} from "@/context/ScrollContext";
import PageLoader, {LoaderStage} from "@/app/Pageloader";
import AeroVideoComponent from "@/app/AeroVideoComponent";
import feature_shield_mobile from "./images/feature_shield_mobile.png";
import feature_shield from "./images/feature_shield.png";
import refresh_line from "@/app/aero/images/refresh-line.svg";
import refresh_feature_mobile1 from "./images/refresh_feature_mobile.png";
import refresh_feature from "./images/refresh_feature.png";
import flashlight_feature_mobile from "./images/flashlight_feature_mobile.png";
import flashlight_feature from "./images/flashlight_feature.png";
import chart_feature_mobile from "./images/chart_feature_mobile.png";
import chart_feature from "./images/chart_feature.png";
import prev_arrow from "@/app/images/prev-arrow.svg";
import next_arrow from "@/app/images/next-arrow.svg";
import {Swiper, SwiperSlide} from "swiper/react";
import test_results_aero from "./images/test_result_terra.png";
import bottom_product_image from "./images/productImage.png";
import review_image1 from "@/app/aero/images/review_image1.png";
import review_image2 from "@/app/aero/images/review_image2.png";
import review_image3 from "@/app/aero/images/review_image3.png";
import review_image4 from "@/app/aero/images/review_image4.png";
import review_image5 from "@/app/aero/images/review_image5.png";

import settings_desk from "./images/settings_desk.png";
import settings_mob from "./images/settings_mob.png";
import TerraTrackRecord from "@/app/terra/components/TerraTrackRecords";
import TerraVideoComponent from "@/app/terra/components/TerraVideoComponent";
import CalculatorSection from "@/components/CalculatorSection";
import TerraDemo from "@/app/terra/components/TerraDemo/TerraDemo";

const TerraClientComponent = () => {
    const {t, language} = useLanguage();
    const {activePopup, setActivePopup} = useThxContext()
    const [isMobile, setIsMobile] = useState(false);
    const [selectedValue, setSelectedValue] = useState(1);
    const [widgetSize, setWidgetSize] = useState<{
        width: number;
        height: number;
    } | null>(null);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            const smallTablet = window.innerWidth > 550;
            console.log(2, mobile, smallTablet)

            setWidgetSize({
                width: mobile && smallTablet ? 750 : mobile ? 450 : 800,
                height: mobile ? 600 : 270,
            });
        };

        handleResize();
        window.addEventListener("resize", handleResize);

        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const reviews_images:any = [review_image1, review_image2, review_image3, review_image4, review_image5];

    const reviews = t.terra.reviewsList.map((review:any, index:number) => ({
        ...review,
        image: reviews_images[index]
    }));


    const [isActive, setIsActive] = useState(false)

    const bot_info_popup = {
        bot_info: t.aero.botInfoPopup.botInfo,
        bot_name: "TERRA EA",
        bot_price: String(TERRA_PRICE_USD)
    };


    const swiperRef: any = useRef(null);


    const fastEase = [0.25, 0.1, 0.25, 1.0];

    const pointVariants: any = {
        hidden: {
            opacity: 0,
            y: 20,
            rotate: 0.001
        },
        visible: (i: any) => ({
            opacity: 1,
            y: 0,
            transition: {
                delay: i * 0.1,
                duration: 0.5,
                ease: fastEase
            }
        })
    };
    const {scrollToSection} = useScroll()!;

    const fadeNumeric: HTMLMotionProps<any> = {
        initial: "hidden",
        whileInView: "visible",
        viewport: {once: true, amount: 0.1},
        variants: pointVariants
    };

    const baseTransition: any = {duration: 0.7, ease: fastEase};
    const baseViewport = {once: true, amount: 0.1};

    const fadeUp: HTMLMotionProps<any> = {
        initial: {opacity: 0, y: 30, translateZ: 0},
        whileInView: {opacity: 1, y: 0, translateZ: 0},
        viewport: baseViewport,
        transition: baseTransition
    };


    const botsList = [...t.home.botsList]

    console.log(selectedValue)


    const [heroReady, setHeroReady] = useState(false);
    const [stages, setStages] = useState<Partial<Record<LoaderStage, boolean>>>({});
    const handleStage = useCallback(
        (s: LoaderStage) => setStages(prev => (prev[s] ? prev : {...prev, [s]: true})),
        []
    );
    const handleReady = useCallback(() => setHeroReady(true), []);

    const handleLoaderDone = useCallback(() => {
        const id = window.location.hash.replace("#", "");
        if (!id) return;

        const element = document.getElementById(id);
        if (!element) return;

        const headerOffset = 80;

        if (element.offsetHeight > window.innerHeight * 0.8) {
            const top = element.getBoundingClientRect().top + window.pageYOffset;
            window.scrollTo({top: top - headerOffset, behavior: "smooth"});
        } else {
            element.scrollIntoView({behavior: "smooth", block: "center"});
        }
    }, []);

    return (
        <div className="product_page terra">

            <PopupBot
                bot_info={bot_info_popup.bot_info}
                bot_name={bot_info_popup.bot_name}
                price={bot_info_popup.bot_price}
                isActive={isActive}
                setIsActive={setIsActive}
                activeThx={activePopup}
                setActiveThx={setActivePopup}
            />

            <PageLoader stages={stages} ready={heroReady} onDone={handleLoaderDone}/>


            <div className="hero_block_aero">
                <div className="aero_hero_information">
                    <motion.h1
                        className="aero_hero_h1"
                        {...fadeNumeric}
                        custom={1}
                    >
                        Автоматическая свинговая торговля в диапазоне
                    </motion.h1>

                    <motion.div
                        className="aero_hero_desc"
                        {...fadeNumeric}
                        custom={2}
                    >
                        Terra покупает у поддержки и продаёт у сопротивления на сырьевых кросс-курсах — спокойно и по чётким правилам.
                    </motion.div>

                    <div className="aero_hero_buttons">
                        <motion.a
                            className="view_live_performance"
                            href="#view-live-performance"
                            {...fadeNumeric}
                            custom={3}
                        >
                            {t.aero.hero.viewPerformance}
                        </motion.a>

                        <motion.a
                            className="explore_the_strategy"
                            href="#explore-strategy"
                            {...fadeNumeric}
                            custom={4}
                        >
                            {t.aero.hero.exploreStrategy}
                        </motion.a>
                    </div>

                    <motion.a
                        href="#purchase-bot"
                        {...fadeNumeric}
                        custom={5}
                        className="ready_to_start"
                        dangerouslySetInnerHTML={{__html: t.aero.hero.getTerra}}
                    />
                </div>
            </div>

            <TerraVideoComponent/>

            <motion.div className="positive_features" {...fadeUp}>
                {t.aero.features.label}
            </motion.div>

            <div className="inside_aero_container">
                <motion.h2 {...fadeUp}>
                    Что внутри Terra?
                </motion.h2>

                <div className="inside_aero_features_list">
                    <motion.div
                        className="feature feature--main"
                        {...fadeNumeric}
                        custom={1}
                    >
                        <div className="feature-title">
                            <img src={bar_chart.src} alt=""/>
                            Самая длительная статистика из нашего ассортимента
                        </div>

                        <div className="feature-desc">
                            Terra торгует на реальных счетах с января 2024 года. Каждая сделка открыта на Myfxbook — результат можно проверить за любой месяц.
                        </div>

                        <picture>
                            <source
                                media="(max-width: 767px)"
                                srcSet={feature_shield_mobile.src}
                            />

                            <img
                                src={feature_shield.src}
                                alt=""
                                className="feature_shield_img"
                            />
                        </picture>
                    </motion.div>

                    <motion.div
                        className="feature feature--strategy"
                        {...fadeNumeric}
                        custom={2}
                    >
                        <div className="feature_info_container">
                            <div className="feature-title">
                                <img src={stack_line.src} alt=""/>
                                Три сырьевых кросса
                            </div>

                            <div className="feature-desc">
                                Австралийский, новозеландский и канадский доллары завязаны на одни рынки и двигаются вместе. Кросс-курсы между ними большую часть времени ходят в диапазоне.
                            </div>
                        </div>

                        <picture>
                            <source
                                media="(max-width: 767px)"
                                srcSet={refresh_feature_mobile1.src}
                            />

                            <img src={refresh_feature.src} alt=""/>
                        </picture>
                    </motion.div>

                    <motion.div
                        className="feature feature--protection"
                        {...fadeNumeric}
                        custom={3}
                    >
                        <div className="feature_info_container">
                            <div className="feature-title">
                                <img src={flashlight_line1.src} alt=""/>
                                Торговля от ключевых зон
                            </div>

                            <div className="feature-desc">
                                Terra входит там, где цена уже не раз разворачивалась: у поддержки покупает, у сопротивления продаёт. Перед каждой сделкой проверяет спред.
                            </div>
                        </div>

                        <picture>
                            <source
                                media="(max-width: 767px)"
                                srcSet={flashlight_feature_mobile.src}
                            />

                            <img src={flashlight_feature.src} alt=""/>
                        </picture>
                    </motion.div>

                    <motion.div
                        className="feature feature--setup"
                        {...fadeNumeric}
                        custom={4}
                    >
                        <div className="feature_info_container">
                            <div className="feature-title">
                                <img src={shield_check_line.src} alt=""/>
                                Защитный стоп-лосс
                            </div>

                            <div className="feature-desc">
                                Позиции страхует стоп-лосс: если цена уйдёт
                                слишком далеко против входа, сделки
                                закроются, а убыток не выйдет за заданный
                                уровень.
                            </div>
                        </div>

                        <picture>
                            <source
                                media="(max-width: 767px)"
                                srcSet={chart_feature_mobile.src}
                            />

                            <img src={chart_feature.src} alt=""/>
                        </picture>
                    </motion.div>

                    <motion.div
                        className="feature feature--news"
                        {...fadeNumeric}
                        custom={5}
                    >
                        <div className="feature_info_container">
                            <div className="feature-title">
                                <img src={settings_line.src} alt=""/>
                                Один график. Простая настройка.
                            </div>

                            <div className="feature-desc">
                                Запустите Terra на одном графике AUDCAD
                                M5 — она сама торгует все три пары. Нужен счёт с хеджированием и депозит от $1 000.
                            </div>
                        </div>

                        <picture>
                            <source
                                media="(max-width: 767px)"
                                srcSet={settings_mob.src}
                            />

                            <img src={settings_desk.src} alt=""/>
                        </picture>
                    </motion.div>
                </div>
            </div>


            <TerraDemo/>


            <div className="additional_security_parameters_container">
                <motion.div className="positive_features" {...fadeUp}>
                    ЗАЩИТА КАПИТАЛА
                </motion.div>

                <motion.h2 {...fadeUp}>
                    Дополнительные защитные параметры
                </motion.h2>
                <div className="container_main_description">
                    Поверх стратегии работают параметры, которые держат риск под контролем в любой фазе рынка.
                </div>

                <div className="security_parameters_fs">
                    <div className="security_parameters">
                        {[{
                            image: parameters_icon1,
                            label: "EQUITY",
                            title: "Стоп по equity",
                            description: "Предел просадки по средствам счёта: если он достигнут, Terra закрывает позиции."
                        }, {
                            image: parameters_icon2,
                            label: "CORRELATION",
                            title: "Корреляционный блок",
                            description: "Terra не открывает вторую ставку на ту же валюту через другую пару - риск неудваивается."
                        }, {
                            image: parameters_icon3,
                            label: "WEEK OPEN",
                            title: "Спокойное начало недели",
                            description: "Пока после выходных спреды широкие, Terra не торгует."
                        }, {
                            image: parameters_icon4,
                            label: "LIMIT",
                            title: "Аккуратные доборы",
                            description: "Лимитные ордера и не больше одного уровня за свечу: в резком импульсе Terra не спешит."
                        }, {
                            image: parameters_icon5,
                            label: "POSITIONS",
                            title: "Ограничение позиций",
                            description: "Число одновременно открытых позиций ограничено заранее."
                        }, {
                            image: parameters_icon6,
                            label: "LOT",
                            title: "Лот от баланса",
                            description: "Объём растёт вместе со счётом и сам уменьшается, если брокер изменит плечо."
                        },].map((el, idx) =>
                            <div className="security_parameters_item" key={el.title + idx}>
                                <div className="parameters_header">
                                    <img src={el.image.src} alt=""/>
                                    <div className="parameters_label">
                                        {el.label}
                                    </div>
                                </div>

                                <div className="parameters_title">
                                    {el.title}
                                </div>
                                <div className="parameters_desc">
                                    {el.description}
                                </div>
                            </div>)}

                    </div>
                </div>
            </div>



            <TerraTrackRecord t={t} language={language}/>


            <div className="algo_feedback_block">
                <div className="feedback_h2">
                    <motion.h2 {...fadeUp}>
                        <span>{t.terra.reviews.titleAccent}</span> {t.terra.reviews.title}
                    </motion.h2>

                    <div className="reviews_nav">
                        <div
                            className="nav-btn prev"
                            onClick={() => swiperRef.current?.slidePrev()}
                        >
                            <img src={prev_arrow.src} alt="" />
                        </div>
                        <div
                            className="nav-btn next"
                            onClick={() => swiperRef.current?.slideNext()}
                        >
                            <img src={next_arrow.src} alt="" />
                        </div>
                    </div>
                </div>


                <motion.div className="slider-container" {...fadeUp}>


                    <Swiper
                        loop
                        modules={[Pagination]}
                        pagination={{
                            clickable: true,
                            el: '.custom-pagination',
                        }}
                        spaceBetween={24}
                        slidesPerView={3}
                        onBeforeInit={(swiper) => {
                            swiperRef.current = swiper;
                        }}
                        breakpoints={{
                            0: { slidesPerView: 1 },
                            768: { slidesPerView: 2 },
                            1024: { slidesPerView: 3 },
                        }}
                    >
                        {reviews.map((review:any, i:any) => (
                            <SwiperSlide key={i} className="review_item">
                                <img src={review.image.src} alt=""/>
                                <div className="review_author">{review.name}</div>
                                <div className="review_description">{review.text}</div>
                            </SwiperSlide>
                        ))}

                        <div className="custom-pagination"></div>
                    </Swiper>

                </motion.div>

                <motion.div className="center-btn" {...fadeUp}>
                    <a href="https://t.me/+ZjmgYnV_mh9jOGMy" target="_blank" rel="noreferrer">
                        <div className="more_reviews_button">
                            {t.terra.reviews1.more}
                        </div>
                    </a>
                </motion.div>


            </div>

            <div className="test_result">
                <h2>
                    {t.terra.tests.title} <span>{t.terra.tests.titleAccent}</span>
                </h2>
                <div className="test_details_block_fs">
                    <div className="test_details_block">

                        <div className="test_grid_container">
                            <div className="test_result_f">
                                <div className="test_theme">
                                    {t.terra.tests.period}
                                </div>
                                <div className="test_detail_item">
                                    {t.terra.tests.timeframe}
                                    <div className="test_detail_number">
                                        5 МИНУТ (M5)
                                    </div>
                                </div>
                                <div className="test_detail_item">
                                    {t.terra.tests.dates}
                                    <div className="test_detail_number">
                                        -
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="test_theme">
                                    {t.terra.tests.depositProfit}
                                </div>
                                <div className="test_numbers_grid">
                                    <div className="test_numbers_grid_item">
                                        <div className="test_item_name">
                                            {t.terra.tests.startDeposit}
                                        </div>
                                        <div className="test_item_number">
                                            -
                                        </div>
                                    </div>
                                    <div className="test_numbers_grid_item">
                                        <div className="test_item_name">
                                            {t.terra.tests.netProfit}
                                        </div>
                                        <div className="test_item_number">
                                            -
                                        </div>
                                    </div>
                                </div>

                                <div className="test_detail_item">
                                    {t.terra.tests.pairs}
                                    <div className="test_detail_number">
                                        AUDCAD / NZDCAD / AUDNZD
                                    </div>
                                </div>
                            </div>

                            <div className="test_result_f">
                                <div className="test_theme">
                                    {t.terra.tests.risk}
                                </div>
                                <div className="test_detail_item mb16">
                                    {t.terra.tests.maxDrawdown}
                                    <div className="test_detail_number">
                                       -
                                    </div>
                                </div>

                                <div className="test_theme mt-auto">
                                    {t.terra.tests.trades}
                                </div>
                                <div className="test_detail_item">
                                    {t.aero.tests.winTrades}
                                    <div className="test_detail_number">
                                       -
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="test_result_image">
                            <img src={test_results_aero.src} alt="Test results chart"/>
                        </div>
                    </div>
                </div>
            </div>


            {/*<div className="how_to_fs">
                <div className="how_to_block">
                    <motion.div className="learn_ho_to" {...fadeLeft}>
                        <div className="how_to_main_info">
                            {t.aero.propInfo.title}
                        </div>
                        <a href="https://teletype.in/@volodymyrbbk/d-OhuPGz2YL" target="_blank" rel="noreferrer">
                            <div className="read_more_button">
                                {t.aero.propInfo.button}
                            </div>
                        </a>
                    </motion.div>
                    <motion.div className="hot_to_image" {...fadeRight}>
                        <img src={how_to_image.src} alt=""/>
                    </motion.div>
                </div>
            </div>*/}


            <CalculatorSection startPercentage={25}/>

            <div className="buy_block_fs" id="purchase-bot">
                <div className="buy_block">

                    <motion.div className="buy_block_image" {...fadeNumeric} custom={1}>
                        <img src={bottom_product_image.src} alt="Terra EA"/>
                    </motion.div>

                    <motion.div className="buy_block_info" {...fadeNumeric} custom={2}>
                        <div className="product_name_bottom">
                            TERRA EA
                        </div>
                        <div className="product_desc_bottom">
                            {t.aero.buy.desc}
                        </div>
                        <div className="buy_block_bot_stat">
                            {t.aero.results.stats.map((stat: any, index: number) => (
                                <div className="bot_stat_item" key={index}>
                                    <div className="bot_stat_name">{stat.label}</div>
                                    <div className="bot_stat_num">{stat.value}</div>
                                </div>
                            ))}
                        </div>

                        <div className="bot_stat_price">
                            {t.terra.buy.price}
                            <div className="price_block_bottom">
                                {TERRA_PRICE_USD}
                                <span>USD</span>
                            </div>
                        </div>

                        <div className="bot_marquee">
                            <div className="bot_marquee_group">
                                {botsList.map((el, idx) =>
                                    el.name === "Aero EA" ?
                                        <span className="marquee_text"
                                              key={el.name + idx}>{el.oneTimePayment} · {el.lifetimeAccess} · {el.allUpdatesIncluded} · {el.oneTimePayment} · {el.lifetimeAccess} · {el.allUpdatesIncluded}</span> : ""
                                )}

                            </div>

                        </div>

                        <div className="bottom_buttons_block">{/* terra_purchase_block */}
                            <AddToCartButton className="button_buy_bottom" product={{
                                id: "terra-ea",
                                name: "TERRA EA",
                                imageSrc: bottom_product_image.src,
                                unitPrice: TERRA_PRICE_USD,
                            }}>
                                {t.terra.buy.buy}
                            </AddToCartButton>
                            {/* TODO: Set the real Terra MQL5 URL before enabling this optional button. */}
                            {/* <a className="open_mql5_bottom"
                               href="https://example.invalid/REPLACE_WITH_TERRA_MQL5_URL"
                               target="_blank"
                               rel="noopener noreferrer">
                                {t.buttons.openMql}
                                <img src={mql5_button.src} alt=""/>
                            </a>*/}
                            {/* <div className="piece_pay_bottom" onClick={() => setIsActive(true)}>
                                {t.terra.buy.parts}
                            </div>*/}
                        </div>
                    </motion.div>
                </div>
            </div>
            {/*
            <Footer/>
            */}
            <EarthFooter/>

            <div className="tech_page_footer_list desk_none">
                <a href="/terms-and-conditions" className="footer_menu_item">
                    {t.legalFooter.termsAndConditions}
                </a>
                <a href="/software-use-trading-risk-disclosure" className="footer_menu_item">
                    {t.legalFooter.softwareUseTradingRiskDisclosure}
                </a>
                <a href="/privacy-policy" className="footer_menu_item">
                    {t.legalFooter.privacyPolicy}
                </a>
                <div className="copyrights_algo desk_none_none">
                    @algo 2026
                </div>
            </div>
        </div>
    );
};

export default TerraClientComponent;