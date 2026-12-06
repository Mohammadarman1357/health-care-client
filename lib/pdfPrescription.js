import { jsPDF } from 'jspdf';

export function downloadPrescriptionPdf(prescription) {
  if (!prescription) return;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  // Header bar
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Health Care', 40, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Digital Clinical Prescription', 40, 56);
  doc.text(`Rx No: ${prescription.prescriptionNumber || ''}`, pageWidth - 40, 38, { align: 'right' });
  doc.text(
    `Date: ${prescription.consultationDate || new Date(prescription.createdAt).toISOString().slice(0, 10)}`,
    pageWidth - 40,
    56,
    { align: 'right' }
  );

  y = 112;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(prescription.doctorName || 'Attending Physician', 40, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const quals = (prescription.doctorQualifications || []).join(', ');
  doc.text(`${prescription.doctorTitle || ''}${quals ? ` · ${quals}` : ''}`, 40, y + 16);
  if (prescription.doctorRegistrationNumber) {
    doc.text(`Reg. No: ${prescription.doctorRegistrationNumber}`, 40, y + 30);
  }

  // Patient Box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(40, y + 44, pageWidth - 80, 52, 4, 4, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Patient: ${prescription.patientName || ''}`, 52, y + 64);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Gender: ${prescription.patientGender || 'N/A'}   |   DOB: ${prescription.patientAgeOrDob || 'N/A'}   |   Mode: ${prescription.consultationType || ''}`,
    52,
    y + 82
  );

  y += 120;

  // Vitals if present
  const vitals = prescription.vitals || {};
  const vitalParts = [
    vitals.bloodPressure ? `BP: ${vitals.bloodPressure}` : '',
    vitals.pulse ? `Pulse: ${vitals.pulse}` : '',
    vitals.temperature ? `Temp: ${vitals.temperature}` : '',
    vitals.weight ? `Weight: ${vitals.weight}` : '',
  ].filter(Boolean);

  if (vitalParts.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Recorded Vitals', 40, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(vitalParts.join('   ·   '), 40, y + 15);
    y += 36;
  }

  // Diagnosis
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Clinical Diagnosis', 40, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const diagLines = doc.splitTextToSize(prescription.diagnosis || '', pageWidth - 80);
  doc.text(diagLines, 40, y + 16);
  y += 24 + diagLines.length * 14;

  // Medications
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Rx — Prescribed Medications', 40, y);
  y += 18;

  (prescription.medications || []).forEach((med, idx) => {
    if (y > 720) {
      doc.addPage();
      y = 48;
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(40, y, pageWidth - 40, y);
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`${idx + 1}. ${med.name} (${med.dosage})`, 40, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`${med.frequency}  ·  Duration: ${med.duration}`, 54, y + 14);
    if (med.instructions) {
      const instLines = doc.splitTextToSize(`Instructions: ${med.instructions}`, pageWidth - 96);
      doc.text(instLines, 54, y + 28);
      y += 34 + instLines.length * 12;
    } else {
      y += 26;
    }
  });

  if ((prescription.labTests || []).length > 0) {
    y += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Recommended Investigations', 40, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(prescription.labTests.join(', '), 40, y + 16);
    y += 36;
  }

  if (prescription.followUpDate || prescription.additionalNotes) {
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Follow-up & Advice', 40, y);
    doc.setFont('helvetica', 'normal');
    if (prescription.followUpDate) {
      doc.text(`Follow-up Date: ${prescription.followUpDate}`, 40, y + 15);
      y += 16;
    }
    if (prescription.additionalNotes) {
      const noteLines = doc.splitTextToSize(prescription.additionalNotes, pageWidth - 80);
      doc.text(noteLines, 40, y + 16);
    }
  }

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(40, 785, pageWidth - 40, 785);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Health Care Platform · Verified Digital Prescription · Developed by Mohammad Arman', 40, 802);

  doc.save(`${prescription.prescriptionNumber || 'prescription'}.pdf`);
}
