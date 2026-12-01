import "./globals.css";

export const metadata = {
  title: "GoPratle",
  description: "Build an event brief for planners, performers, and crew.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
