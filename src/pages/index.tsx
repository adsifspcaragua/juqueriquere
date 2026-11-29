// PÁGINA INICIAL

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { usePageTitle } from "../lib/hooks/usePageTitle.ts";
import { getLike, getPublicUrl } from "../lib/services/crud";
import { db } from "../lib/dexie";

import SimpleButton from "../components/ui/buttons/SimpleButton.tsx";
import Scanner from "../components/Scanner.tsx";

import Logo from '../assets/logo.webp';

import { InstallPrompt } from "../utils/InstallPrompt.tsx";
import { IosInstallPrompt } from "../utils/IosInstallPrompt.tsx";

const DESCRICAO_BANNER_PADRAO =
	"Localizado às margens do Rio Juqueriquerê, o Parque Natural Municipal do Juqueriquerê é a primeira unidade de conservação de proteção integral municipal, cujos objetivos básicos são a preservação dos ecossistemas e biodiversidade e a realização de pesquisa científica.";

export default function Index(){

    usePageTitle("Início");
	
	const [openScanner, setOpenScanner] = useState(false);
	const [bannerUrl, setBannerUrl] = useState<string | null>(null);
	const [textoPreviewBanner, setTextoPreviewBanner] = useState<string | null>(null);
	const isBannerPreview = new URLSearchParams(window.location.search).has("bannerPreview");
	const sobreCache = useLiveQuery(() => db.sobre.orderBy("id").first(), []);
	const descricaoBanner = isBannerPreview
		? textoPreviewBanner !== null
			? textoPreviewBanner.trim() || DESCRICAO_BANNER_PADRAO
			: sobreCache?.descricao_banner_inicio?.trim() || DESCRICAO_BANNER_PADRAO
		: sobreCache?.descricao_banner_inicio?.trim() || DESCRICAO_BANNER_PADRAO;

	useEffect(() => {
		const handleBannerPreview = (event: MessageEvent) => {
			if (event.origin !== window.location.origin) return;
			if (event.data?.type !== "homepage-banner-preview") return;
			if (event.data.bannerUrl !== null && typeof event.data.bannerUrl !== "string") return;
			if (
				event.data.bannerText !== undefined &&
				event.data.bannerText !== null &&
				typeof event.data.bannerText !== "string"
			) return;

			setBannerUrl(event.data.bannerUrl);
			if (event.data.bannerText === null || typeof event.data.bannerText === "string") {
				setTextoPreviewBanner(event.data.bannerText);
			}
		};

		if (isBannerPreview) {
			window.addEventListener("message", handleBannerPreview);
			return () => window.removeEventListener("message", handleBannerPreview);
		}

		let ativo = true;

		async function carregarBanner() {
			try {
				const imagensLocais = await db.imagens
					.filter((imagem) =>
						imagem.caminho_arquivo?.startsWith("inicio/") ||
						imagem.legenda === "Banner da página inicial"
					)
					.toArray();

				if (ativo && imagensLocais.length > 0) {
					const caminho = imagensLocais[0].caminho_arquivo;
					if (caminho.startsWith("data:") || caminho.startsWith("http")) {
						setBannerUrl(caminho);
					} else {
						setBannerUrl(getPublicUrl(caminho));
					}
				}

				if (navigator.onLine) {
					const banners = await getLike<{ id: number; caminho_arquivo: string; legenda?: string | null }>(
						"imagens",
						"caminho_arquivo",
						"inicio/%",
						"id, caminho_arquivo, legenda",
						"id",
						false
					);
					const data = banners[0];

					if (data) {
						await db.imagens.put({
							id: data.id,
							caminho_arquivo: data.caminho_arquivo,
							legenda: data.legenda ?? undefined,
						});
						if (ativo) {
							if (data.caminho_arquivo.startsWith("http")) {
								setBannerUrl(data.caminho_arquivo);
							} else {
								setBannerUrl(getPublicUrl(data.caminho_arquivo));
							}
						}
					}
				}
			} catch (error) {
				console.error("Erro ao carregar banner da página inicial:", error);
			}
		}

		carregarBanner();
		return () => {
			ativo = false;
		};
	}, [isBannerPreview]);

	useEffect(() => {
		if (openScanner) {
			document.body.style.overflow = "hidden";
		} else {
			document.body.style.overflow = "";
		}

		return () => {
			document.body.style.overflow = "";
		};
	}, [openScanner]);

	return (
        <>
			<InstallPrompt/>
			<IosInstallPrompt/>

			<div className="vertical gap30">
				<div
					className="bannerInicio horizontal"
					style={bannerUrl ? {
						backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.6)), url("${bannerUrl}")`
					} : undefined}
				>
					<div className="conteudo vertical">
						<div className="paddingHeader"></div>
						<img src={Logo} alt="Logo Parque" />
						<p>{descricaoBanner}</p>
						<SimpleButton raio="10" path="/sobre/">
							Mais informações
						</SimpleButton>
					</div>
				</div>
				<section className="vertical gap30" id="inicio">
					<div className="vertical">
						<div className="vertical" id="scannercard">
							<div className="vertical">
								<h1>Vamos explorar?</h1>
								<p>
									Cada QR Code é uma nova descoberta!
								</p>
								<p>
									Use o leitor e embarque em uma jornada cheia de histórias e curiosidades pelo parque.
								</p>
							</div>
							<SimpleButton
								tema="dark"
								icon="QR"
								raio="10"
								onClick={() => setOpenScanner(true)}
							>
								Ler QR Code
							</SimpleButton>
						</div>
					</div>

					<div className="carrossel horizontal" id="CarrosselInicio">
						<div className="carrosselCard vertical gap15" id="trilhas">
							<div className="vertical">
								<h1>Trilhas</h1>
								<p>
									Explore caminhos serenos, admire vistas deslumbrantes e encontre a paz na jornada.
								</p>
							</div>
							<SimpleButton path="/trilhas" raio="10">
								Ir para Trilhas
							</SimpleButton>
						</div>
						<div className="carrosselCard vertical gap15" id="especies">
							<div className="vertical">
								<h1>Pontos de Interesse</h1>
								<p>
									Descubra as espécies nativas do parque e aprenda mais sobre os seres que habitam esse espaço.
								</p>
							</div>
							<SimpleButton path="/pontos" raio="10">
								Ir para Pontos de Interesse
							</SimpleButton>
						</div>
					</div>
				</section>
				<br />
			</div>

			<Scanner
				open={openScanner}
				onClose={() => setOpenScanner(false)}
			/>
        </>
	);
}