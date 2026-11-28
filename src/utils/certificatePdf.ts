import { jsPDF } from 'jspdf';
import type { CertificateRecord, FullLesson } from '../types/lms';

/**
 * Generates and triggers an instant A4 landscape institutional PDF download
 * for a verified FLUENT IMMERSION level completion certificate.
 */
export function downloadCertificatePdf(cert: CertificateRecord): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297mm
  const pageH = doc.internal.pageSize.getHeight(); // 210mm

  // Deep royal indigo canvas background
  doc.setFillColor(13, 16, 52);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Subtle inner midnight surface
  doc.setFillColor(21, 24, 75);
  doc.roundedRect(10, 10, pageW - 20, pageH - 20, 4, 4, 'F');

  // Double metallic gold border
  doc.setDrawColor(245, 197, 66);
  doc.setLineWidth(1.2);
  doc.roundedRect(12, 12, pageW - 24, pageH - 24, 3, 3, 'S');
  doc.setDrawColor(168, 85, 247);
  doc.setLineWidth(0.4);
  doc.roundedRect(15.5, 15.5, pageW - 31, pageH - 31, 2.5, 2.5, 'S');

  // Top Header Emblem Band
  doc.setTextColor(250, 204, 21);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('FLUENT IMMERSION  •  ESCOLA DIGITAL DE INGLÊS (A1 AO C2)', pageW / 2, 30, {
    align: 'center',
  });

  // Main Certificate Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.text('CERTIFICADO DE CONCLUSÃO', pageW / 2, 46, { align: 'center' });

  // Gold horizontal accent divider
  doc.setDrawColor(250, 204, 21);
  doc.setLineWidth(0.8);
  doc.line(pageW / 2 - 48, 52, pageW / 2 + 48, 52);

  // Intro line
  doc.setTextColor(199, 210, 254);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Certificamos oficialmente que', pageW / 2, 66, { align: 'center' });

  // Student Full Name
  doc.setTextColor(250, 204, 21);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text((cert.studentName || 'Estudante').toUpperCase(), pageW / 2, 81, { align: 'center' });

  // Body description
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12.5);
  const bodyText =
    `concluiu com êxito o programa ${cert.courseName} (Nível CEFR ${cert.cefrLevel}), ` +
    `cumprindo carga horária total de ${cert.workloadHours} horas de imersão estruturada e alcançando ` +
    `aproveitamento de ${cert.examScore}% no Exame Final de 40 questões (nota mínima exigida: 60%).`;

  const wrappedBody = doc.splitTextToSize(bodyText, 220);
  doc.text(wrappedBody, pageW / 2, 96, { align: 'center', lineHeightFactor: 1.5 });

  // Highlight Seal Box (Level + Score + Workload)
  doc.setFillColor(15, 18, 58);
  doc.setDrawColor(99, 102, 241);
  doc.setLineWidth(0.4);
  doc.roundedRect(36, 122, pageW - 72, 24, 3, 3, 'FD');

  const issuedDate = new Date(cert.issuedAt).toLocaleDateString('pt-BR');

  doc.setFontSize(8.5);
  doc.setTextColor(165, 180, 252);
  doc.setFont('helvetica', 'bold');
  doc.text('NÍVEL CEFR', 64, 130, { align: 'center' });
  doc.text('APROVEITAMENTO', 118, 130, { align: 'center' });
  doc.text('CARGA HORÁRIA', 174, 130, { align: 'center' });
  doc.text('DATA DE EMISSÃO', 230, 130, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(String(cert.cefrLevel), 64, 139, { align: 'center' });
  doc.setTextColor(52, 211, 153);
  doc.text(`${cert.examScore}%`, 118, 139, { align: 'center' });
  doc.setTextColor(255, 255, 255);
  doc.text(`${cert.workloadHours} horas`, 174, 139, { align: 'center' });
  doc.text(issuedDate, 230, 139, { align: 'center' });

  // Signature & Verification Footer Row
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(42, 171, 122, 171);
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('Coordenação Acadêmica — FLUENT IMMERSION', 82, 177, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(165, 180, 252);
  doc.text('Diretoria Pedagógica CEFR (A1–C2)', 82, 182, { align: 'center' });

  // Verification Code Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(165, 180, 252);
  doc.text('CÓDIGO DE AUTENTICIDADE PÚBLICA', 214, 166, { align: 'center' });
  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(34, 211, 238);
  doc.text(cert.verificationCode, 214, 174, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(199, 210, 254);
  doc.text('Valide em /verify usando o código acima', 214, 180, { align: 'center' });

  // Transparency Note
  doc.setFontSize(7.2);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Documento digital emitido pela escola online FLUENT IMMERSION comprovando conclusão de nível e carga horária. Não substitui exames internacionais externos (IELTS, TOEFL, Cambridge).',
    pageW / 2,
    191,
    { align: 'center' }
  );

  const safeCode = cert.verificationCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`Certificado-Fluent-Immersion-${cert.cefrLevel}-${safeCode}.pdf`);
}

/**
 * Downloads a structured study worksheet PDF for any lesson directly from the Lesson Player.
 */
export function downloadLessonWorksheetPdf(lesson: FullLesson): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFillColor(21, 24, 75);
  doc.rect(0, 0, pageW, 34, 'F');
  doc.setTextColor(250, 204, 21);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`FLUENT IMMERSION  •  WORKSHEET OFICIAL  •  NÍVEL ${lesson.cefr}`, 16, 13);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text(`Unit ${lesson.moduleNumber} — Lesson ${lesson.lessonNumber}: ${lesson.title}`, 16, 24, {
    maxWidth: pageW - 32,
  });

  y = 44;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Objetivos da Aula', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const obj of lesson.objectivesPt) {
    const lines = doc.splitTextToSize(`• ${obj}`, pageW - 32);
    doc.text(lines, 16, y);
    y += lines.length * 5 + 1.5;
  }

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Gramática: ${lesson.grammar.title}`, 16, y);
  y += 6;
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text(`Estrutura: ${lesson.grammar.structure}`, 16, y, { maxWidth: pageW - 32 });
  y += 6;
  doc.setFont('helvetica', 'normal');
  const gLines = doc.splitTextToSize(lesson.grammar.explanationPt, pageW - 32);
  doc.text(gLines, 16, y);
  y += gLines.length * 5 + 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Vocabulário Essencial', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const v of lesson.vocabulary.slice(0, 8)) {
    const line = `${v.word} (${v.ipa}) — ${v.translationPt}: "${v.exampleEn}"`;
    const wrapped = doc.splitTextToSize(`• ${line}`, pageW - 32);
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
    doc.text(wrapped, 16, y);
    y += wrapped.length * 4.8 + 1.5;
  }

  y += 4;
  if (y > 235) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Reading & Transcrição', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const readLines = doc.splitTextToSize(lesson.reading.passageEn, pageW - 32);
  doc.text(readLines, 16, y);
  y += readLines.length * 4.8 + 4;

  const transcript = lesson.transcription || lesson.listening.scriptEn;
  if (transcript) {
    if (y > 245) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.text('Transcrição / Listening Script:', 16, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const trLines = doc.splitTextToSize(transcript, pageW - 32);
    doc.text(trLines, 16, y);
  }

  const slug = lesson.id.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`Worksheet-${lesson.cefr}-${slug}.pdf`);
}

export function downloadLessonReadingTxt(lesson: FullLesson): void {
  const transcript = lesson.transcription || lesson.listening.scriptEn;
  const content = [
    `FLUENT IMMERSION — ${lesson.cefr} — ${lesson.title}`,
    '====================================================',
    '',
    'READING TEXT (ENGLISH):',
    lesson.reading.passageEn,
    '',
    'TRADUÇÃO (PORTUGUÊS):',
    lesson.reading.translationPt,
    '',
    'TRANSCRIÇÃO / LISTENING SCRIPT:',
    transcript,
    '',
    'VOCABULÁRIO:',
    ...lesson.vocabulary.map((v) => `- ${v.word} (${v.ipa}) = ${v.translationPt} | ${v.exampleEn}`),
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Leitura-${lesson.cefr}-${lesson.id.replace(/[^a-zA-Z0-9_-]/g, '')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
