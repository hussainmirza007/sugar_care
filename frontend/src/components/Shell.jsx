export default function Shell({ children, wide = false }) {
  return (
    <div className="min-h-screen px-4 py-6 md:px-6 md:py-10">
      <main className={"mx-auto w-full pb-16 " + (wide ? "max-w-6xl" : "max-w-xl")}>{children}</main>
      <div className="pointer-events-none fixed bottom-3 right-4 text-xs text-stone-500">
        Developed by HM007
      </div>
    </div>
  );
}
