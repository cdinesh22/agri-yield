 import { NextRequest, NextResponse } from "next/server";
 import { generateNdviSeries, ndviStats } from "@/lib/ndvi";
 
 export async function GET(req: NextRequest) {
   const { searchParams } = new URL(req.url);
   const lat = searchParams.get("lat");
   const lon = searchParams.get("lon");
   const start = searchParams.get("start") || undefined;
   const end = searchParams.get("end") || undefined;
   const sowingDate = searchParams.get("sowingDate") || undefined;
   const seed = Number(searchParams.get("seed") || 42);
   const days = Number(searchParams.get("days") || 60);
 
   // If external NDVI service URL is configured, try proxying
   const serviceUrl = process.env.NDVI_SERVICE_URL?.replace(/\/$/, "");
   if (serviceUrl && lat && lon && start && end) {
     try {
       const url = `${serviceUrl}/ndvi?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
       const resp = await fetch(url, { next: { revalidate: 3600 } });
       if (resp.ok) {
         const json = await resp.json();
         return NextResponse.json(json);
       }
     } catch (_) {
       // fall through to stub
     }
   }
 
   // Fallback: stub series
   try {
     const series = generateNdviSeries({ days, seed, sowingDate });
     const stats = ndviStats(series);
     return NextResponse.json({ series, stats });
   } catch (err) {
     return NextResponse.json({ error: "Failed" }, { status: 500 });
   }
 }
