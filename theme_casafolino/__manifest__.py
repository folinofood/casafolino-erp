# -*- coding: utf-8 -*-
{
    'name': 'Theme Casafolino',
    'version': '18.0.1.0.0',
    'category': 'Theme/eCommerce',
    'summary': 'Tema premium per rivenditori — Italian luxury design',
    'description': """
Theme Casafolino
================

Tema completo per Odoo 18 Website con il programma rivenditori integrato.

Design:
- Palette luxury italiana (navy, oro antico, crema calda)
- Tipografia: Cormorant Garamond (titoli) + Inter (corpo testo)
- Header dark con logo centrato o laterale
- Footer elegante a 4 colonne con newsletter
- Homepage modulare (hero, collezioni, programma rivenditori, statistiche)
- Shop personalizzato con badge prezzi rivenditori
- Snippet esclusivi per il website builder

Tier rivenditori integrati:
- Silver (0–50K €/anno) → –20%
- Gold  (50K–150K €/anno) → –30%
- Platinum (+150K €/anno) → –40%

Dipende da:
- website_reseller_portal (programma rivenditori)
- website_sale (e-commerce Odoo)
    """,
    'author': 'Casafolino',
    'website': 'https://www.casafolino.it',
    'depends': [
        'website',
        'website_sale',
        'website_reseller_portal',
    ],
    'data': [
        # Asset SCSS/CSS — registrati come ir.asset
        'data/ir_asset_data.xml',
        # Template QWeb — layout, header, footer
        'views/layout_views.xml',
        # Homepage
        'views/pages/homepage.xml',
        # Snippet per il website builder
        'views/snippets/snippets_views.xml',
        'views/snippets/options_views.xml',
    ],
    'images': [
        'static/description/theme_screenshot.png',
    ],
    'installable': True,
    'application': False,
    'auto_install': False,
    'license': 'LGPL-3',
}
