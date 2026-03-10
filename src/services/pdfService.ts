import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

export const generateCollegeReport = (data: any) => {
  const doc = new jsPDF();
  const timestamp = format(new Date(), 'yyyy-MM-dd HH:mm:ss');

  doc.setFontSize(20);
  doc.text('Sentinel Campus - Academic Report', 14, 22);
  
  doc.setFontSize(10);
  doc.text(`Generated on: ${timestamp}`, 14, 30);

  // NBA Metrics
  doc.setFontSize(14);
  doc.text('NBA Accreditation Metrics', 14, 45);
  
  autoTable(doc, {
    startY: 50,
    head: [['Metric', 'Value']],
    body: data.nbaMetrics.map((m: any) => [m.metric_name, m.value]),
  });

  // Department Summary
  doc.text('Departmental Overview', 14, (doc as any).lastAutoTable.finalY + 15);
  
  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 20,
    head: [['Department', 'Students', 'Faculty', 'Avg Attendance']],
    body: data.departments.map((d: any) => [
      d.name,
      d.studentCount,
      d.facultyCount,
      `${d.avgAttendance}%`
    ]),
  });

  doc.save(`College_Report_${format(new Date(), 'yyyyMMdd')}.pdf`);
};

export const generateTranscript = (student: any, grades: any[]) => {
  const doc = new jsPDF();
  
  doc.setFontSize(22);
  doc.text('OFFICIAL TRANSCRIPT', 105, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.text(`Student Name: ${student.name}`, 14, 40);
  doc.text(`Student ID: ${student.id}`, 14, 47);
  doc.text(`Department: ${student.departmentName}`, 14, 54);
  doc.text(`Email: ${student.email}`, 14, 61);

  autoTable(doc, {
    startY: 70,
    head: [['Course Code', 'Course Name', 'Grade', 'Status']],
    body: grades.map(g => [g.code, g.name, g.marks, g.marks >= 40 ? 'PASS' : 'FAIL']),
  });

  const avg = grades.reduce((acc, g) => acc + g.marks, 0) / (grades.length || 1);
  doc.text(`Cumulative GPA Equivalent: ${(avg / 10).toFixed(2)} / 10.0`, 14, (doc as any).lastAutoTable.finalY + 15);

  doc.save(`Transcript_${student.name.replace(' ', '_')}.pdf`);
};
