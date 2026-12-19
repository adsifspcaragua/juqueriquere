import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import SimpleButton from "./buttons/SimpleButton";
import { generateQrCode, downloadQrCode } from "../../utils/qrcodeUtils.ts"; 

interface QrCodeModalProps {
    isOpen: boolean;
    onClose: () => void;
    path: string;
    title: string;
}

export default function QrCodeModal({ isOpen, onClose, path, title }: QrCodeModalProps) {
    const [qrCodeData, setQrCodeData] = useState<{ path: string; dataUrl: string } | null>(null);

    useEffect(() => {
        // Só gera o QR Code se o modal estiver aberto e houver um path válido
        if (!isOpen || !path) return;

        let ativo = true;
        generateQrCode(path)
            .then((dataUrl) => {
                if (ativo) setQrCodeData({ path, dataUrl });
            })
            .catch((error: unknown) => {
                if (!ativo) return;
                console.error("Erro ao gerar QR Code:", error);
                alert("Não foi possível gerar o QR Code.");
            });

        return () => {
            ativo = false;
        };
    }, [isOpen, path]);

    const qrCodeDataUrl = qrCodeData?.path === path ? qrCodeData.dataUrl : "";

    const handleDownload = () => {
        if (qrCodeDataUrl) {
            downloadQrCode(qrCodeDataUrl, title);
        }
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="modal vertical center">
            <div className="modal-content card vertical gap15" style={{ alignItems: 'center' }}>
                
                <h2>QR Code</h2>
                <p style={{ textAlign: 'center' }}>{title}</p>

                {qrCodeDataUrl && (
                    <img 
                        src={qrCodeDataUrl} 
                        alt={`QR Code de ${title}`} 
                        style={{ width: '250px', height: '250px',  borderRadius: '20px', border:'5px solid var(--verdeEscuro)' }} 
                    />
                )}

                <div className="vertical btnFull gap5" style={{ marginTop: '10px' }}>
                    <SimpleButton tema="dark" icon="download" raio="10" onClick={handleDownload}>
                        Baixar
                    </SimpleButton>
                    <SimpleButton tema="light" icon="X" raio="10" onClick={onClose}>
                        Fechar
                    </SimpleButton>
                </div>
            </div>
        </div>,
        document.body
    );
}