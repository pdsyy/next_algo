"use client";

import { useLanguage } from "@/context/LanguageProvider";

// Terra strategy tester report. Keep the period and symbols from the page.
const initialDeposit = 10000;
const netProfit = 448;
const equityDrawdown = 19.99;
const profitableTrades = 611;
const totalTrades = 794;

export default function TerraTestMetrics() {
    const { t } = useLanguage()!;
    const labels = t.terra.tests;
    const terra = t.terra.pageContent.tests;

    return (
        <div className="test_grid_container">
            <div className="test_result_f">
                <div className="test_theme">{labels.period}</div>
                <div className="test_detail_item">
                    {labels.timeframe}
                    <div className="test_detail_number">{terra.timeframeValue}</div>
                </div>
                <div className="test_detail_item">
                    {labels.dates}
                    <div className="test_detail_number">01.01.2017 - 01.01.2027</div>
                </div>
            </div>

            <div>
                <div className="test_theme">{labels.depositProfit}</div>
                <div className="test_numbers_grid">
                    <div className="test_numbers_grid_item">
                        <div className="test_item_name">{labels.startDeposit}</div>
                        <div className="test_item_number">{initialDeposit.toFixed(2)}</div>
                    </div>
                    <div className="test_numbers_grid_item">
                        <div className="test_item_name">{labels.netProfit}</div>
                        <div className="test_item_number" title={netProfit.toFixed(2)}>
                            +{netProfit}%
                        </div>
                    </div>
                </div>
                <div className="test_detail_item">
                    {labels.pairs}
                    <div className="test_detail_number">AUDCAD / NZDCAD / AUDNZD</div>
                </div>
            </div>

            <div className="test_result_f">
                <div className="test_theme">{labels.risk}</div>
                <div className="test_detail_item mb16">
                    {terra.maxEquityDrawdown}
                    <div className="test_detail_number">{equityDrawdown.toFixed(2)}%</div>
                </div>
                <div className="test_theme mt-auto">{labels.trades}</div>
                <div className="test_detail_item">
                    {terra.winTrades}
                    <div className="test_detail_number" title={`${profitableTrades} / ${totalTrades}`}>
                        {((profitableTrades / totalTrades) * 100).toFixed(2)}%
                    </div>
                </div>
            </div>
        </div>
    );
}
