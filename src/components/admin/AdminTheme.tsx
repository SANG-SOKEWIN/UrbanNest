import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

/** The boundary of the dashboard design: font and tokens apply only inside it. */
export function AdminTheme({ children }: { children: React.ReactNode }) {
  return <div className={`admin ${inter.variable} antialiased`}>{children}</div>;
}
