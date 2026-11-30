import { useMutation } from '@tanstack/react-query';
import { aiClient } from '../../aiApi';
import { quickStartResponseSchema, type QuickStartResponse } from '../../utils/quickStart';

type QuickStartRequest = {
	state: QuickStartResponse['state'] | null;
	action: 'answer' | 'confirm';
	transcribe: boolean;
	message?: string;
	path?: string;
};

export const useSendQuickStartMessage = () =>
	useMutation({
		mutationFn: async ({ transcribe, ...request }: QuickStartRequest) => {
			const response = await aiClient.post<unknown>('/quick-start', request, {
				timeout: 180000,
				headers: { 'X-Transcribe': String(transcribe) },
			});
			return quickStartResponseSchema.parse(response.data);
		},
	});
