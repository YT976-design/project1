import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface UrgentRequest {
  id: number;
  priority: 'High' | 'Medium' | 'Low';
  urgencyRank: number;
  patientName: string;
  description: string;
  location: string;
  timeAgo: string;
  minutesAgo: number;
}

interface HospitalServiceItem {
  icon: string;
  name: string;
  statusText: string;
}

interface Hospital {
  name: string;
  status: 'Available' | 'Limited';
  distance: string;
  eta: string;
  services: string[];
}

@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './staff.html'
})
export class Staff {
  sortBy: 'urgency' | 'recent' = 'urgency';

  urgentRequests: UrgentRequest[] = [
    {
      id: 1,
      priority: 'High',
      urgencyRank: 1,
      patientName: 'Ahmed Ben Ali',
      description: 'Broken leg after an accident',
      location: 'Riverside, 24 km',
      timeAgo: '2 min ago',
      minutesAgo: 2
    },
    {
      id: 2,
      priority: 'Medium',
      urgencyRank: 2,
      patientName: 'Fatma Trabelsi',
      description: 'Severe abdominal pain',
      location: 'Riverside, 18 km',
      timeAgo: '5 min ago',
      minutesAgo: 5
    },
    {
      id: 3,
      priority: 'Low',
      urgencyRank: 3,
      patientName: 'Mohamed Gharbi',
      description: 'High fever',
      location: 'Riverside, 12 km',
      timeAgo: '10 min ago',
      minutesAgo: 10
    }
  ];

  selectedRequest: UrgentRequest = this.urgentRequests[0];

  hospitalServices: HospitalServiceItem[] = [
    { icon: '🚑', name: 'Ambulance', statusText: '24/7' },
    { icon: '🧲', name: 'IRM', statusText: 'Available' },
    { icon: '🩻', name: 'Scanner', statusText: '(CT)' },
    { icon: '🧪', name: 'Laboratory', statusText: 'Tests' },
    { icon: '🛏️', name: 'Emergency', statusText: 'Beds' }
  ];

  hospitals: Hospital[] = [
    {
      name: 'Riverside Medical Center',
      status: 'Available',
      distance: '2.3 km',
      eta: '8 min',
      services: ['Ambulance', 'IRM', 'Scanner', 'Emergency']
    },
    {
      name: 'Central Hospital',
      status: 'Available',
      distance: '5.8 km',
      eta: '12 min',
      services: ['Ambulance', 'Laboratory', 'Emergency']
    },
    {
      name: 'City General Hospital',
      status: 'Limited',
      distance: '8.1 km',
      eta: '15 min',
      services: ['Scanner', 'Laboratory']
    }
  ];

  hospitalSearch = '';
  serviceFilter = 'All Services';
  hospitalsExpanded = true;

  assignedHospital = 'Riverside Medical Center';
  responseMessage = '';
  responseSent = false;

  aiQuestion = '';
  aiReply = 'Ask me anything about medical knowledge, diagnosis help, or hospital procedures...';

  get sortedRequests(): UrgentRequest[] {
    return [...this.urgentRequests].sort((a, b) =>
      this.sortBy === 'urgency' ? a.urgencyRank - b.urgencyRank : a.minutesAgo - b.minutesAgo
    );
  }

  get filteredHospitals(): Hospital[] {
    return this.hospitals.filter((hospital) => {
      const matchesName = hospital.name.toLowerCase().includes(this.hospitalSearch.trim().toLowerCase());
      const matchesService =
        this.serviceFilter === 'All Services' || hospital.services.includes(this.serviceFilter);
      return matchesName && matchesService;
    });
  }

  selectRequest(req: UrgentRequest) {
    this.selectedRequest = req;
    this.responseSent = false;
  }

  selectHospital(hospitalName: string) {
    this.assignedHospital = hospitalName;
    this.responseSent = false;
  }

  sendAiQuestion() {
    const q = this.aiQuestion.trim();
    if (!q) return;

    this.aiReply = `Triage & protocol guidance for "${q}": verify patient stability, confirm ${this.assignedHospital} capacity, and attach dispatch instructions before sending.`;
    this.aiQuestion = '';
  }

  sendResponse() {
    this.responseSent = true;
    setTimeout(() => {
      this.responseSent = false;
    }, 4000);
  }
}