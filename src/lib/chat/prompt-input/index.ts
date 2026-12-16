import Root from './prompt-input.svelte';
import Textarea from './prompt-input-textarea.svelte';
import Toolbar from './prompt-input-toolbar.svelte';
import Submit from './prompt-input-submit.svelte';
import Action from './prompt-input-action.svelte';
import Attach from './prompt-input-attach.svelte';
import Attachments from './prompt-input-attachments.svelte';
import Select from './prompt-input-select.svelte';

export type { PromptInputSelectItem } from './prompt-input-select.svelte';
export { getPromptInput, type PromptInputContext } from './context.js';

export {
	Root,
	Textarea,
	Toolbar,
	Submit,
	Action,
	Attach,
	Attachments,
	Select,
	//
	Root as PromptInput,
	Textarea as PromptInputTextarea,
	Toolbar as PromptInputToolbar,
	Submit as PromptInputSubmit,
	Action as PromptInputAction,
	Attach as PromptInputAttach,
	Attachments as PromptInputAttachments,
	Select as PromptInputSelect
};
