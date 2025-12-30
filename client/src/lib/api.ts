import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Mock Data for Demo
const mockStreams = [
  { id: 1, name: 'Project Alpha', description: 'AI-driven music mastering', currentGate: 2, ownerId: 3, status: 'active' },
  { id: 2, name: 'Project Beta', description: 'Blockchain royalty tracking', currentGate: 0, ownerId: 3, status: 'active' },
  { id: 3, name: 'Project Gamma', description: 'VR Concert Experience', currentGate: 4, ownerId: 3, status: 'active' },
];

const mockMetrics = {
  totalStreams: 3,
  pendingReviews: 1,
  totalMRR: 150000,
  avgVelocity: "4.2 days",
  distribution: { 0: 1, 2: 1, 4: 1 }
};

const mockHistory = [
  { type: 'GATE_REVIEW', date: '2024-04-15T10:00:00Z', data: { gate: 3, status: 'approved', comments: 'Ready for scale.', reviewerId: 2 } },
  { type: 'EVIDENCE_UPLOAD', date: '2024-04-14T14:30:00Z', data: { title: 'Scale Plan', fileType: 'Spec', gate: 3, uploaderId: 3 } },
  { type: 'GATE_REVIEW', date: '2024-03-15T09:00:00Z', data: { gate: 2, status: 'approved', comments: 'MVP is functional.', reviewerId: 2 } },
];

const mockNotifications = [
  { id: 1, message: 'Project Alpha passed Gate 1!', type: 'success', isRead: 0, createdAt: '2024-05-01T10:00:00Z' },
  { id: 2, message: 'Please upload P&L for Project Beta', type: 'warning', isRead: 0, createdAt: '2024-04-28T15:00:00Z' },
];

// Interceptor to mock responses on error
api.interceptors.response.use(
  response => response,
  error => {
    console.warn('API Error, falling back to mock data:', error.config.url);
    
    if (error.config.url.includes('/governance/streams') && !error.config.url.includes('history') && !error.config.url.includes('evidence')) {
      return Promise.resolve({ data: mockStreams });
    }
    if (error.config.url.includes('/governance/metrics')) {
      return Promise.resolve({ data: mockMetrics });
    }
    if (error.config.url.includes('/history')) {
      return Promise.resolve({ data: mockHistory });
    }
    if (error.config.url.includes('/notifications')) {
      return Promise.resolve({ data: mockNotifications });
    }
    
    return Promise.reject(error);
  }
);

// Add a request interceptor to include the auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const evidenceApi = {
  getUploadUrl: async (filename: string, fileType: string, streamId: number, gateId: number) => {
    const response = await api.post('/governance/evidence/upload-url', { filename, fileType, streamId, gateId });
    return response.data;
  },
  
  uploadToS3: async (uploadUrl: string, file: File) => {
    // Direct upload to S3 (or mock URL)
    // Note: We don't use the main 'api' instance here to avoid adding Authorization headers to S3 requests
    await axios.put(uploadUrl, file, {
      headers: {
        'Content-Type': file.type
      }
    });
  },

  createEvidence: async (streamId: number, gateId: number, type: string, title: string, s3Key: string) => {
    const response = await api.post('/governance/evidence', { streamId, gateId, type, title, s3Key });
    return response.data;
  },

  getStreamEvidence: async (streamId: number) => {
    const response = await api.get(`/governance/streams/${streamId}/evidence`);
    return response.data;
  }
};

export default api;
