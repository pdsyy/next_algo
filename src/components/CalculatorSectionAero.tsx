"use client";
import YieldCalculator, { type CalculatorProps } from "./yield-calculator/YieldCalculator";

export default function CalculatorSectionAero(props: CalculatorProps = {}) {
  return <YieldCalculator {...props} bot="aero" />;
}
