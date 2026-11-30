import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aiClient } from '../../aiApi';
import { endConversation, getConversationId } from './useEndConversation';

describe('endConversation', () => {
	const post = vi.spyOn(aiClient, 'post');

	beforeEach(() => {
		post.mockReset();
		post.mockResolvedValue({});
	});

	it('tells the AI API once, with the reason, so it can finish while the page closes', () => {
		endConversation('c-1', 'project_created');
		endConversation('c-1', 'left_page');

		expect(post).toHaveBeenCalledTimes(1);
		expect(post).toHaveBeenCalledWith(
			'/conversations/c-1/end',
			{ reason: 'project_created' },
			{ adapter: 'fetch', fetchOptions: { keepalive: true } },
		);
	});

	it('ignores a failed request', () => {
		post.mockRejectedValue(new Error('offline'));

		expect(() => endConversation('c-2', 'left_page')).not.toThrow();
	});
});

describe('getConversationId', () => {
	it('reads the ID from the state the AI API returned', () => {
		expect(getConversationId({ conversation_id: 'c-1' })).toBe('c-1');
		expect(getConversationId({ conversation_id: 5 })).toBeUndefined();
		expect(getConversationId(undefined)).toBeUndefined();
	});
});
