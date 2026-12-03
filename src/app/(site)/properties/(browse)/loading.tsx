// Kept inside the (browse) group: a loading boundary above [slug] would turn its 404s into 200s.
export default function Loading() {
  return (
    <div className="container-page flex min-h-[70svh] items-center justify-center pt-header">
      <p role="status" className="font-serif text-3xl">Loading homes…</p>
    </div>
  );
}
