import { Link } from 'react-router-dom';
import Scanner from '../Scanner';
import logo from "../../assets/logo.webp";
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import SimpleButton from './buttons/SimpleButton';
import Menu from './Menu';
import '../styles/Header.css';

export default function Header() {
    const location = useLocation();
    const [openScanner, setOpenScanner] = useState(false);
    const [menuState, setMenuState] = useState({
        pathname: location.pathname,
        open: false,
    });
    const openMenu = menuState.pathname === location.pathname && menuState.open;

    function closeMenu() {
        setMenuState({ pathname: location.pathname, open: false });
    }

    function toggleMenu() {
        setMenuState({ pathname: location.pathname, open: !openMenu });
    }

    useEffect(() => {
        if (openMenu) {
            const scrollY = window.scrollY;

            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.width = '100%';
            document.body.style.overflowY = 'scroll';

            return () => {
                document.body.style.position = '';
                document.body.style.top = '';
                document.body.style.width = '';
                document.body.style.overflowY = '';

                window.scrollTo(0, scrollY);
            };
        }
    }, [openMenu]);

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
            <header className="horizontal">
                <Link to="/" className="logo">
                    <img src={logo} alt="logo do parque" />
                </Link>

                <nav className="horizontal gap15">
                    <div className="horizontal center">
                        <SimpleButton
                            path='/'
                            tema='none'
                            icon='Home'
                            type='back'
                        >Início</SimpleButton>
                        <SimpleButton
                            path='/Mapa'
                            tema='none'
                            icon='Explorar'
                            type='back'
                        >Mapa</SimpleButton>
                        <SimpleButton
                            path='/sobre'
                            tema='none'
                            icon='Sobre'
                            type='back'
                        >Sobre</SimpleButton>
                    </div>
                    <div className="linhaVertical"></div>
                    <div className="horizontal center gap5">
                        <div
                            className="navBtn"
                            id="scanner"
                            onClick={() => setOpenScanner(true)}
                        ></div>
                        <div
                            className={`navBtn ${openMenu ? 'active' : ''}`}
                            id="menu"
                            onClick={toggleMenu}
                        ></div>
                    </div>
                </nav>
            </header>

            <div className="menuMobile horizontal">
                <nav className="horizontal">
                    <SimpleButton
                        path='/'
                        tema='none'
                        icon='Home'
                    />

                    <SimpleButton
                        path='/Mapa'
                        tema='none'
                        icon='Explorar'
                    />

                    <SimpleButton
                        icon='QR'
                        onClick={() => setOpenScanner(true)}
                    />

                    <SimpleButton
                        path='/sobre'
                        tema='none'
                        icon='Sobre'
                    />

                    <SimpleButton
                        tema='none'
                        icon='Menu'
                        onClick={toggleMenu}
                    />
                </nav>
            </div>

            <Menu
                ativo={openMenu}
                onChoice={closeMenu}
            />

            <Scanner
                open={openScanner}
                onClose={() => setOpenScanner(false)}
            />
        </>
    );
}