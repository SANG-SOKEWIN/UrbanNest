// A full screen tall, so the footer does not appear and then jump when the listings arrive.
// Kept inside the (browse) group: a loading boundary above [slug] would turn its 404s into 200s.
export default function Loading() {
  return (
    <div className="container-page flex min-h-svh items-center justify-center pt-header">
      <p role="status" className="font-serif text-3xl">Loading homes…</p>
    </div>
  );
}
