'use client';

import Link from 'next/link';
import { Calendar, SealCheck, StarFill } from '@gravity-ui/icons';
import { ImageWithFallback } from '../ui/Primitives';

export default function DoctorCard({ doctor, onBook }) {
  const specialtyText =
    (doctor.specialties || []).map((s) => s.name).join(', ') || 'General Medicine';
  const hospitalText =
    (doctor.hospitals || []).map((h) => h.name).join(', ') || doctor.chamberAddress || 'Telemedicine';

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors hover:border-slate-300">
      <div className="space-y-4">
        <div className="flex items-start gap-4">
          <ImageWithFallback
            src={doctor.profilePhoto}
            alt={doctor.name}
            fallbackTitle={doctor.name}
            className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-200"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/doctors/${doctor.slug || doctor.id}`}
                className="text-base font-semibold text-slate-900 hover:text-teal-700 truncate transition-colors"
              >
                {doctor.name}
              </Link>
              <SealCheck className="w-4 h-4 text-teal-700 shrink-0" title="Verified Physician" />
            </div>
            <p className="text-sm text-slate-600 truncate">{doctor.title}</p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1.5">
              <span>{specialtyText}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{doctor.experienceYears || 0} yrs exp</span>
              {doctor.reviewCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-700 font-mono-tabular font-medium">
                    <StarFill className="w-3 h-3 text-amber-500" />
                    {doctor.ratingAverage} ({doctor.reviewCount})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
          <p className="truncate">
            <span className="text-slate-400">Qualifications:</span>{' '}
            {(doctor.qualifications || []).join(', ') || 'MBBS'}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Practice:</span> {hospitalText}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Modes:</span>{' '}
            {(doctor.consultationTypes || []).join(' · ')}
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] text-slate-500 block">Consultation Fee</span>
          <span className="text-sm font-bold text-slate-900 font-mono-tabular">
            BDT {doctor.consultationFee}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/doctors/${doctor.slug || doctor.id}`}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap transition-colors"
          >
            Profile
          </Link>
          {onBook ? (
            <button
              type="button"
              onClick={() => onBook(doctor)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book</span>
            </button>
          ) : (
            <Link
              href={`/doctors/${doctor.slug || doctor.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
