import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface ChatMessage {
  sender: 'ai' | 'doctor';
  text: string;
}

interface PatientAppointment {
  initials: string;
  name: string;
  reason: string;
  time: string;
  status: 'Confirmed' | 'Pending';
  age: number;
  lastVisit: string;
  notes: string;
}

interface ResearchArticle {
  title: string;
  journal: string;
  publishedAgo: string;
  category: string;
  accentColor: string;
}

@Component({
  selector: 'app-doc',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './doc.html'
})
export class Doc {
  questionInput = '';

  quickPrompts = [
    'What are the symptoms of COVID-19?',
    'Treatment options for hypertension?',
    'Latest guidelines for diabetes?'
  ];

  messages: ChatMessage[] = [
    {
      sender: 'ai',
      text: "Hello Dr. ! I'm your medical assistant. Ask me about symptoms, diagnosis, latest guidelines, or any medical question."
    }
  ];

  todaysPatients: PatientAppointment[] = [
    {
      initials: 'SM',
      name: 'Sarah Mbarek',
      reason: 'Follow-up - Hypertension',
      time: '09:00 AM',
      status: 'Confirmed',
      age: 54,
      lastVisit: '12 Oct 2026',
      notes: 'BP stabilized at 128/82 mmHg on Amlodipine 5mg.'
    },
    {
      initials: 'AH',
      name: 'Ahmed Himida',
      reason: 'Initial Consultation',
      time: '09:40 AM',
      status: 'Pending',
      age: 39,
      lastVisit: 'First visit',
      notes: 'Referred for recurring chest tightness during exercise.'
    },
    {
      initials: 'KA',
      name: 'Karim Ayari',
      reason: 'Check-up',
      time: '10:20 AM',
      status: 'Confirmed',
      age: 46,
      lastVisit: '18 May 2026',
      notes: 'Annual cardiovascular screening and lipid panel review.'
    },
    {
      initials: 'LE',
      name: 'Lina Essebai',
      reason: 'Follow-up - Diabetes',
      time: '11:00 AM',
      status: 'Confirmed',
      age: 61,
      lastVisit: '03 Sep 2026',
      notes: 'HbA1c down to 6.8%. Reviewing nutrition & Metformin dosage.'
    }
  ];

  articles: ResearchArticle[] = [
    {
      title: 'New insights into COVID-19 variants',
      journal: 'Nature Medicine',
      publishedAgo: '2 days ago',
      category: 'Virology',
      accentColor: 'from-sky-500 to-indigo-600'
    },
    {
      title: 'Advances in cardiovascular care',
      journal: 'The Lancet',
      publishedAgo: '3 days ago',
      category: 'Cardiology',
      accentColor: 'from-rose-500 to-red-700'
    },
    {
      title: 'Updated guidelines for pneumonia',
      journal: 'NEJM',
      publishedAgo: '5 days ago',
      category: 'Respiratory',
      accentColor: 'from-cyan-500 to-blue-700'
    }
  ];

  selectedPatient: PatientAppointment = this.todaysPatients[0];
  historyExpanded = false;
  followUpExpanded = false;

  followUpPatient = 'Sarah Mbarek';
  followUpDate = '';
  followUpSlot = '09:20 - 09:40';
  followUpBooked = false;

  sendPrompt(promptText?: string) {
    const query = (promptText ?? this.questionInput).trim();
    if (!query) return;

    this.messages.push({ sender: 'doctor', text: query });
    this.questionInput = '';

    setTimeout(() => {
      this.messages.push({
        sender: 'ai',
        text: `Based on current clinical guidelines regarding "${query}": review patient vitals, check contraindications, and verify latest peer-reviewed protocols. (Decision support only)`
      });
    }, 300);
  }

  selectPatientForHistory(patient: PatientAppointment) {
    this.selectedPatient = patient;
    this.historyExpanded = true;
  }

  bookFollowUp() {
    if (!this.followUpDate) return;
    this.followUpBooked = true;
    setTimeout(() => (this.followUpBooked = false), 3000);
  }
}