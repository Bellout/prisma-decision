import { useEffect } from 'react';
import { aiClient } from '../../aiApi';

type EndReason = 'project_created' | 'left_page';

const ended = new Set<string>();

// The AI API logs this so a finished conversation can be told from an abandoned one.
// keepalive lets the request finish while the page is closing.
export const endConversation = (conversationId: string, reason: EndReason) => {
	if (ended.has(conversationId)) return;
	ended.add(conversationId);
	void aiClient
		.post(
			`/conversations/${conversationId}/end`,
			{ reason },
			{ adapter: 'fetch', fetchOptions: { keepalive: true } },
		)
		.catch(() => undefined);
};

// The state is returned unchanged to the AI API, so the ID has no type here.
export const getConversationId = (state: Record<string, unknown> | undefined) =>
	typeof state?.conversation_id === 'string' ? state.conversation_id : undefined;

// Ends the conversation when the page is closed, or when the hook is unmounted or gets
// another conversation (or none, for example while the chat is closed).
export const useEndConversationOnLeave = (conversationId: string | undefined) => {
	useEffect(() => {
		if (!conversationId) return;
		// The same conversation can continue after the chat is opened again.
		ended.delete(conversationId);
		const end = () => endConversation(conversationId, 'left_page');
		window.addEventListener('pagehide', end);
		return () => {
			window.removeEventListener('pagehide', end);
			end();
		};
	}, [conversationId]);
};
