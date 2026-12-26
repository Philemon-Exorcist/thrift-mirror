import "./globals.css";
import Script from "next/script";
export const metadata = { title: "Thrift Mirror", description: "Try on thrift pieces and hold them while you pay." };
export const viewport = { themeColor: "#232f72" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Script id="sw">{`if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')`}</Script></body></html>;
}
