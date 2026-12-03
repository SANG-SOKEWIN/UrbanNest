import { Building2, FileCheck2, KeyRound, LineChart, type LucideIcon } from "lucide-react";

export const services: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Buying",
    description: "Spend your time on the right homes. We narrow the options to your budget and routine, then join you at viewings.",
    icon: KeyRound,
  },
  {
    title: "Leasing",
    description: "Move in knowing what you agreed to. We explain the deposit, notice period and running costs before you sign.",
    icon: Building2,
  },
  {
    title: "Selling",
    description: "Reach serious buyers with a realistic asking price, clear photography and enquiries screened before viewings.",
    icon: LineChart,
  },
  {
    title: "Due diligence",
    description: "Understand the risks before you commit. We coordinate independent lawyers to check title, ownership eligibility and transfer.",
    icon: FileCheck2,
  },
];
