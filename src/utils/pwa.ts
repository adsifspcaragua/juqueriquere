export interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function isPwaStandalone() {
	const standaloneNavigator = window.navigator as Navigator & { standalone?: boolean };
	return window.matchMedia('(display-mode: standalone)').matches ||
		standaloneNavigator.standalone === true;
}

export async function solicitarPersistencia() {
	if (navigator.storage && navigator.storage.persist) {
		const isPersisted = await navigator.storage.persist();
		console.log(`Armazenamento persistente: ${isPersisted ? "concedido" : "negado"}`);
	}
}
