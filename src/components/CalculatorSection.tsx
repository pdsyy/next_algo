"use client";
import YieldCalculator, { type CalculatorProps } from "./yield-calculator/YieldCalculator";

export default function CalculatorSection(props: CalculatorProps = {}) {
  return <YieldCalculator {...props} bot="terra" />;
}
