import "./globals.css";

export const metadata = {
  title: "Moonshot Listing Vote",
  description: "Vote for your token to get listed on Moonshot."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
