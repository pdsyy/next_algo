"use client";
import YieldCalculator, { type CalculatorProps } from "./yield-calculator/YieldCalculator";

export default function CalculatorSectionHydro(props: CalculatorProps = {}) {
  return <YieldCalculator {...props} bot="hydro" />;
}
