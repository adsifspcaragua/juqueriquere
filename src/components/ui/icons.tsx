import seta         from '../../assets/icons/seta1.webp';
import setaDark     from '../../assets/icons/seta12.webp';
import setaBackLight     from '../../assets/icons/setaBackLight.webp';
import setaBackDark     from '../../assets/icons/setaBackDark.webp';
import QRDark       from '../../assets/icons/qr_code_scanner.webp';
import QR           from '../../assets/icons/QR-hover.webp';
import home         from '../../assets/icons/Home.webp';
import menu         from '../../assets/icons/Menu.webp';
import XDark        from '../../assets/icons/X.webp';
import X            from '../../assets/icons/X-dark.webp';
import Explorar     from '../../assets/icons/Explorar.webp';
import Sobre        from '../../assets/icons/Sobre.webp';
import Dificuldade  from '../../assets/icons/Dificuldade-light.webp';
import Distancia    from '../../assets/icons/Distancia-light.webp';
import Tempo        from '../../assets/icons/Tempo-light.webp';
import DificuldadeDark  from '../../assets/icons/Dificuldade.webp';
import DistanciaDark    from '../../assets/icons/Distancia.webp';
import TempoDark        from '../../assets/icons/Tempo.webp';
import Plus from '../../assets/icons/Plus.webp';
import PlusDark from '../../assets/icons/PlusDark.webp';
import Filter from '../../assets/icons/Filter.webp';
import FilterDark from '../../assets/icons/FilterDark.webp';
import Trash from '../../assets/icons/Trash.webp';
import Edit from '../../assets/icons/Edit.webp';
import SaveDark from '../../assets/icons/SaveDark.webp';
import Left from '../../assets/icons/chevronLeft.webp';
import Right from '../../assets/icons/chevronRight.webp';
import logout from '../../assets/icons/Logout.png';
import Select from '../../assets/icons/Select.png';
import download from '../../assets/icons/Download.png';
import downloadLight from '../../assets/icons/DownloadLight.png';
import User from '../../assets/icons/User.webp';
import share from '../../assets/icons/share.webp';

export const icons: Record<string, Record<string, string>> = {
        "default": {
            "seta"          : seta,
            "setaBack"      : setaBackDark,
            "QR"            : QR,
            "Home"          : home,
            "Menu"          : menu,
            "X"             : X,
            "Explorar"      : Explorar,
            "Sobre"         : Sobre,
            "Dificuldade"   : Dificuldade,
            "Distancia"     : Distancia,
            "Tempo"         : Tempo,
            "Plus"          : Plus,
            "Filter"        : Filter,
            "Edit"          : Edit,
            "Left"          : Left,
            "Right"         : Right,
            "download"      : download,
        },
        "dark": {
            "seta"          : setaDark,
            "setaBack"      : setaBackLight,
            "QR"            : QRDark,
            "Home"          : home,
            "Menu"          : menu,
            "X"             : XDark,
            "Explorar"      : Explorar,
            "Sobre"         : Sobre,
            "Dificuldade"   : DificuldadeDark,
            "Distancia"     : DistanciaDark,
            "Tempo"         : TempoDark,
            "PlusDark"      : PlusDark,
            "FilterDark"    : FilterDark,
            "Edit"          : Edit,
            "Save"          : SaveDark,
            "Trash"          : Trash,
            "User"           : User,
            "share"          : share,
            "download"      : downloadLight,


        },
         "none": {
            "seta"          : setaDark,
            "setaBack"      : setaBackLight,
            "QR"            : QRDark,
            "Home"          : home,
            "Menu"          : menu,
            "X"             : XDark,
            "Explorar"      : Explorar,
            "Sobre"         : Sobre,
            "Dificuldade"   : Dificuldade,
            "Distancia"     : Distancia,
            "Tempo"         : Tempo,
            "PlusDark"      : PlusDark,
            "FilterDark"    : FilterDark,
            "Edit"          : Edit,
            "download"      : downloadLight,

        },
         "red": {
            "Trash"          : Trash,
            "setaBack"       : setaBackLight,
            "logout"         : logout
        },
        "light": {
            "seta"          : seta,
            "setaBack"      : setaBackDark,
            "QR"            : QR,
            "Home"          : home,
            "Menu"          : menu,
            "X"             : X,
            "Explorar"      : Explorar,
            "Sobre"         : Sobre,
            "Dificuldade"   : Dificuldade,
            "Distancia"     : Distancia,
            "Tempo"         : Tempo,
            "Plus"          : Plus,
            "Filter"        : Filter,
            "Edit"          : Edit,
            "Left"          : Left,
            "Right"         : Right,
            "User"          : User,
            "share"         : share,
            "download"      : download,

        },
        "select": {
            "seta"          : seta,
            "setaBack"      : setaBackDark,
            "QR"            : QR,
            "Home"          : home,
            "Menu"          : menu,
            "X"             : X,
            "Explorar"      : Explorar,
            "Sobre"         : Sobre,
            "Dificuldade"   : Dificuldade,
            "Distancia"     : Distancia,
            "Tempo"         : Tempo,
            "Plus"          : Plus,
            "Filter"        : Filter,
            "Edit"          : Edit,
            "Left"          : Left,
            "Right"         : Right,
            "select"        : Select,
        },
};