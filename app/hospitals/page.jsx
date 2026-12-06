'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Magnifier, MapPin } from '@gravity-ui/icons';
import { apiFetch } from '../../lib/api';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';
import {
  EmptyState,
  ErrorState,
  ImageWithFallback,
  LoadingCardsSkeleton,
} from '../../components/ui/Primitives';

export default function HospitalsPage() {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHospitals = () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (city.trim()) params.set('city', city.trim());
    apiFetch(`/hospitals?${params.toString()}`)
      .then((res) => setHospitals(res.data || []))
      .catch((err) => setError(err.message || 'Unable to load hospitals.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHospitals();
  }, [q, city]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Hospitals & Clinics
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Explore partner healthcare institutions and view affiliated specialists.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Magnifier className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search hospital name"
                className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter city"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 w-36"
            />
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={loadHospitals} />
        ) : loading ? (
          <LoadingCardsSkeleton count={4} />
        ) : hospitals.length === 0 ? (
          <EmptyState
            title="No hospitals matched"
            description="Adjust your search query or city filter."
            actionLabel="Reset Search"
            onAction={() => {
              setQ('');
              setCity('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {hospitals.map((h) => (
              <Link
                key={h.id}
                href={`/hospitals/${h.slug || h.id}`}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-teal-600 transition-colors flex flex-col sm:flex-row"
              >
                <ImageWithFallback
                  src={h.coverImageUrl || '/images/hospital_modern_facade_1796538043323.jpg'}
                  alt={h.name}
                  fallbackTitle={h.name}
                  variant="hospital"
                  className="w-full sm:w-52 h-48 sm:h-auto object-cover shrink-0"
                />
                <div className="p-6 flex flex-col justify-between gap-3 flex-1">
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-500">
                      {h.type} · {h.city}
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900">{h.name}</h2>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {h.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{h.address}</span>
                    </span>
                    <span className="font-mono-tabular text-teal-700 font-medium shrink-0 ml-2">
                      {h.doctorCount || 0} doctors
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
