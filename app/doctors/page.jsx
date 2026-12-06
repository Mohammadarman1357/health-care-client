'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Magnifier } from '@gravity-ui/icons';
import { apiFetch } from '../../lib/api';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';
import DoctorCard from '../../components/doctors/DoctorCard';
import BookingModal from '../../components/booking/BookingModal';
import {
  EmptyState,
  ErrorState,
  LoadingCardsSkeleton,
} from '../../components/ui/Primitives';

function DoctorsSearchContent() {
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [specialty, setSpecialty] = useState(searchParams.get('specialty') || '');
  const [hospital, setHospital] = useState(searchParams.get('hospital') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [consultationType, setConsultationType] = useState(
    searchParams.get('consultationType') || ''
  );
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [maxFee, setMaxFee] = useState(searchParams.get('maxFee') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'rating');
  const [page, setPage] = useState(1);

  const [doctors, setDoctors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [specialties, setSpecialties] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState(null);

  useEffect(() => {
    Promise.all([apiFetch('/specialties'), apiFetch('/hospitals?limit=50')])
      .then(([specRes, hospRes]) => {
        setSpecialties(specRes.data || []);
        setHospitals(hospRes.data || []);
      })
      .catch(() => {});
  }, []);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (specialty) params.set('specialty', specialty);
      if (hospital) params.set('hospital', hospital);
      if (location.trim()) params.set('location', location.trim());
      if (consultationType) params.set('consultationType', consultationType);
      if (date) params.set('date', date);
      if (maxFee) params.set('maxFee', maxFee);
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '9');

      const res = await apiFetch(`/doctors?${params.toString()}`);
      setDoctors(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load doctors.');
    } finally {
      setLoading(false);
    }
  }, [q, specialty, hospital, location, consultationType, date, maxFee, sort, page]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const resetFilters = () => {
    setQ('');
    setSpecialty('');
    setHospital('');
    setLocation('');
    setConsultationType('');
    setDate('');
    setMaxFee('');
    setSort('rating');
    setPage(1);
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Find Doctors</h1>
          <p className="text-sm text-slate-600 mt-1">
            Search verified specialists across telemedicine and in-person hospital chambers.
          </p>
        </div>
        <p className="text-sm text-slate-600 font-mono-tabular">
          {pagination.total} verified {pagination.total === 1 ? 'doctor' : 'doctors'}
        </p>
      </div>

      {/* Filters Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Magnifier className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search doctor name or keyword"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <select
            value={specialty}
            onChange={(e) => {
              setSpecialty(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
          >
            <option value="">All Specialties</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={hospital}
            onChange={(e) => {
              setHospital(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
          >
            <option value="">All Hospitals & Clinics</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.slug}>
                {h.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            placeholder="City or chamber area (e.g., Dhaka)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <select
            value={consultationType}
            onChange={(e) => {
              setConsultationType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
          >
            <option value="">Any Consultation Mode</option>
            <option value="Instant Telemedicine">Instant Telemedicine</option>
            <option value="Pre-booked Telemedicine">Pre-booked Telemedicine</option>
            <option value="In-person / Chamber Visit">In-person / Chamber Visit</option>
          </select>

          <input
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by available date"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
          />

          <input
            type="number"
            min="0"
            value={maxFee}
            onChange={(e) => {
              setMaxFee(e.target.value);
              setPage(1);
            }}
            placeholder="Max Fee (BDT)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="fee_asc">Sort: Fee Low to High</option>
            <option value="fee_desc">Sort: Fee High to Low</option>
            <option value="experience">Sort: Most Experienced</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {error ? (
        <ErrorState message={error} onRetry={fetchDoctors} />
      ) : loading ? (
        <LoadingCardsSkeleton count={6} />
      ) : doctors.length === 0 ? (
        <EmptyState
          title="No matching doctors found"
          description="Try broadening your specialty, location, or date filters to view available verified specialists."
          actionLabel="Clear Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.map((doc) => (
              <DoctorCard
                key={doc.id}
                doctor={doc}
                onBook={(selected) => setBookingDoctor(selected)}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm font-mono-tabular text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <BookingModal
        doctor={bookingDoctor}
        isOpen={Boolean(bookingDoctor)}
        onClose={() => setBookingDoctor(null)}
      />
    </main>
  );
}

export default function DoctorsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <Suspense fallback={<div className="max-w-7xl mx-auto p-8"><LoadingCardsSkeleton count={6} /></div>}>
        <DoctorsSearchContent />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
