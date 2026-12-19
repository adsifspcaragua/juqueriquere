// IosInstallPrompt.tsx
import { useState } from 'react';
import { createPortal } from 'react-dom';
import SimpleButton from '../components/ui/buttons/SimpleButton';
import share from '../assets/icons/share.webp';
import add from '../assets/icons/add.webp';
import icon from '../assets/icon.png';
import { isPwaStandalone } from './pwa';

export function IosInstallPrompt() {
	const [dismissed, setDismissed] = useState(false);
	const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
		(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
	const showPrompt = isIos && !isPwaStandalone() && !dismissed;

	if (!showPrompt) return null;

	return (
		<>
			{createPortal(
				<div className="modal vertical center">
					<div className='pwaCard card vertical center'>
						<div className="vertical gap15 center">
							<img src={icon} style={{width:70}}/>
							<div className='vertical'>
								<h2>adicionar</h2>
								<h2>à tela inicial</h2>
							</div>
						</div>

						<p>Acesse as trilhas offline de forma mais rápida!</p>

						<div className="vertical gap5">
							<p>Toque no botão <strong>Compartilhar</strong> <img src={share} id='shareIcon'/> e depois em <strong>"Adicionar à Tela de Início"</strong><img src={add} id='addIcon' />.</p>
						</div>

						<div className='horizontal justifyCenter gap15'>
							<SimpleButton
								tema='dark'
								raio='10'
								icon='none'
								onClick={() => setDismissed(true)}
							>
								Entendi
							</SimpleButton>
						</div>
					</div>

				</div>,
				document.body
			)}
		</>

	);
}