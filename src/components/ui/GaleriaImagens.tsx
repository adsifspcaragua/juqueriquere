import Carousel from './Carousel';
import imgNotFound from '../../assets/img/imgNotFound.webp';

interface GaleriaImagensProps {
    imagens?: string[];
}

export default function GaleriaImagens({ imagens }: GaleriaImagensProps) {
    const imagensExibicao = imagens?.length ? imagens : [imgNotFound];

    const items = imagensExibicao.map((imagem, index) => (
        <div key={String(index)}>
            <img src={imagem} alt={`Imagem ${index + 1}`} loading="lazy" />
        </div>
    ));

    return (
        <Carousel
            items={items}
            ariaLabel="Galeria de imagens"
            itemWidth="100%"
        />
    );
}