import Link from 'next/link';
export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card p-8 max-w-sm text-center">
        <div className="text-4xl">🍗</div>
        <h1 className="font-bold text-lg mt-3">You are offline</h1>
        <p className="text-sm text-zinc-500 mt-1">ChickenOS needs internet for billing and stock so your data stays correct. Please reconnect and try again.</p>
        <Link href="/shop/pos" className="btn-primary mt-4 w-full">Retry</Link>
      </div>
    </div>
  );
}
