export default function Docs() {
  return (
    <div className="min-h-[60vh]">
      <div className="mx-auto w-full max-w-4xl px-6 sm:px-8 lg:px-10 py-10">
        <h1 className="text-3xl font-bold">Documentation</h1>
        <div className="mt-4 space-y-3 text-zinc-600 dark:text-zinc-300 text-sm">
          <p>Quick start:</p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Run the NDVI microservice or set NDVI_SERVICE_URL to a deployed instance.</li>
            <li>Create .env.local in the project root and set NDVI_SERVICE_URL.</li>
            <li>Start Next.js with <code>npm run dev -- -p 3001</code>.</li>
          </ol>
          <p className="mt-3">APIs:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><code>POST /api/predict</code> - returns predicted yield, confidence, recommendations.</li>
            <li><code>GET /api/weather</code>, <code>/api/soil</code> - debug endpoints.</li>
            <li><code>GET /api/ndvi</code> - NDVI time series (proxies to external service if configured).</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
