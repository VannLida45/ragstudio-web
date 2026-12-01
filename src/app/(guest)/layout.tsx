// Guest pages (public link, widget): no sidebar, no header.
export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
