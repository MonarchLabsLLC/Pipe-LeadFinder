import { Inter, JetBrains_Mono } from "next/font/google"
import "@/app/globals.css"
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
})

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
})

export function Document({lang = "en",children}: {lang?: string; children: React.ReactNode}) {
  return <html lang={lang} data-scroll-behavior="smooth" className="scroll-smooth" suppressHydrationWarning>
    <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>{children}</body>
  </html>
}
