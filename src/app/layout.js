import './globals.css'
import TabNav from '@/components/TabNav'

export const metadata = {
  title: 'FlowTrack | Self-Improvement Cockpit',
  description: 'Track your daily schedule, mental training, and growth — all in one place.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <TabNav />
        {children}
      </body>
    </html>
  )
}
