'use client';

import { use } from 'react';
import VideoRoom from '../../../components/telemedicine/VideoRoom';

export default function TelemedicineConsultationPage({ params }) {
  const resolved = use(params);
  return <VideoRoom appointmentId={resolved.appointmentId} />;
}
