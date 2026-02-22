# -*- coding: utf-8 -*-
{
    'name': 'Website Reseller Portal',
    'version': '18.0.1.0.0',
    'category': 'Website/eCommerce',
    'summary': 'Portale rivenditori con registrazione, approvazione e prezzi dedicati',
    'description': """
Website Reseller Portal
=======================

Modulo per la gestione dei rivenditori sul sito web Odoo 18.

Funzionalità:
- Pagina di registrazione per i rivenditori (form sul sito web)
- Workflow di approvazione tramite backend Odoo
- Prezzi dedicati visibili solo ai rivenditori approvati
- Portale personale rivenditore (area "Il mio account")
- Notifiche email automatiche (ricevuta richiesta, approvazione, rifiuto)
- Gestione listini prezzi per rivenditori

Flusso:
1. Il rivenditore si registra tramite il form sul sito web
2. L'amministratore riceve notifica e valuta la richiesta
3. In caso di approvazione, viene creato un account portale per il rivenditore
4. Il rivenditore accede al sito e vede i prezzi riservati dal listino assegnato
    """,
    'author': 'Casafolino',
    'website': 'https://www.casafolino.it',
    'depends': [
        'base',
        'website',
        'website_sale',
        'portal',
        'mail',
        'sale_management',
        'auth_signup',
    ],
    'data': [
        'security/reseller_portal_security.xml',
        'security/ir.model.access.csv',
        'data/mail_template_data.xml',
        'data/reseller_pricelist_data.xml',
        'wizard/reseller_reject_wizard_views.xml',
        'views/reseller_application_views.xml',
        'views/res_partner_views.xml',
        'views/website_reseller_menus.xml',
        'templates/reseller_portal_templates.xml',
        'templates/website_sale_inherit_templates.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            'website_reseller_portal/static/src/css/reseller_portal.css',
            'website_reseller_portal/static/src/js/reseller_portal.js',
        ],
    },
    'images': ['static/description/banner.png'],
    'installable': True,
    'application': False,
    'auto_install': False,
    'license': 'LGPL-3',
}
