import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="bg-white border-t border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200">
          <div className="space-y-3">
            <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
              Health Care
            </Link>
            <p className="text-sm text-slate-600 leading-relaxed">
              Verified specialist discovery, telemedicine video consultations, chamber bookings, and
              structured digital prescriptions in one connected care platform.
            </p>
            <p className="text-xs font-medium text-slate-800 pt-1">
              Developed by Mohammad Arman
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Care Services</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/doctors" className="hover:text-teal-700 transition-colors">
                  Find Verified Doctors
                </Link>
              </li>
              <li>
                <Link href="/specialties" className="hover:text-teal-700 transition-colors">
                  Medical Specialties
                </Link>
              </li>
              <li>
                <Link href="/hospitals" className="hover:text-teal-700 transition-colors">
                  Hospitals & Clinics
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-teal-700 transition-colors">
                  How Telemedicine Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Portals</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/login" className="hover:text-teal-700 transition-colors">
                  Patient & Doctor Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-teal-700 transition-colors">
                  Register as Patient
                </Link>
              </li>
              <li>
                <Link href="/register?role=doctor" className="hover:text-teal-700 transition-colors">
                  Join as Verified Doctor
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-teal-700 transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Platform & Legal</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/about" className="hover:text-teal-700 transition-colors">
                  About Health Care
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-teal-700 transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-teal-700 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-teal-700 transition-colors">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Health Care. All rights reserved.</p>
          <p className="font-medium text-slate-700">Developed by Mohammad Arman</p>
        </div>
      </div>
    </footer>
  );
}
