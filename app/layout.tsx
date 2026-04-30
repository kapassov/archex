import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archex",
  description: "Private SaaS для этичного поведенческого профайлинга и AI-отчетов."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('archex-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}"
          }}
        />
        {children}
      </body>
    </html>
  );
}
