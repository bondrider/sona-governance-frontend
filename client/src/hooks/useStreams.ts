import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface Stream {
  id: number;
  name: string;
  description: string;
  currentGate: number;
  ownerId: number;
  createdAt: string;
  updatedAt: string;
}

export function useStreams() {
  return useQuery({
    queryKey: ['streams'],
    queryFn: async () => {
      const { data } = await api.get<Stream[]>('/governance/streams');
      return data;
    },
  });
}

export function useCreateStream() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newStream: { name: string; description: string }) => {
      const { data } = await api.post('/governance/streams', newStream);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['streams'] });
    },
  });
}
