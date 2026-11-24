export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function apiFetchBootstrap() {
  const res = await fetch(`${API_BASE}/api/web/bootstrap`);
  return res.json();
}

export async function apiFetchEstablecimientos(region: string, provincia?: string) {
  const params = new URLSearchParams();
  params.set('region', region);
  if (provincia) params.set('provincia', provincia);
  params.set('limit', '250');
  const res = await fetch(`${API_BASE}/api/web/establecimientos?${params.toString()}`);
  if (!res.ok) return null;
  return res.json();
}
