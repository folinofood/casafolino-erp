# -*- coding: utf-8 -*-
{
    'name': 'Aggiornamento Massivo Ordini',
    'version': '16.0.1.0.0',
    'summary': 'Modifica massiva di campi su ordini di acquisto, trasferimenti e prodotti',
    'description': """
Aggiornamento Massivo Ordini
============================
Permette di modificare in modo massivo:

* **Magazzino di consegna** sugli ordini di acquisto (anche già confermati o ricevuti)
* **Posizione di destinazione** sui trasferimenti di magazzino (picking)
* **Route/percorsi logistici** sui prodotti
* **Responsabile acquisti** su più ordini contemporaneamente

Funzionalità:
-------------
- Selezione multipla degli ordini/record da aggiornare
- Anteprima delle modifiche prima di applicarle
- Aggiornamento a cascata: modifica l'ordine d'acquisto E i relativi picking automaticamente
- Cronologia delle operazioni di bulk update nel chatter
    """,
    'author': 'CasaFolino',
    'website': 'https://www.casafolino.com',
    'category': 'Inventory/Purchase',
    'license': 'LGPL-3',
    'depends': [
        'purchase',
        'stock',
        'purchase_stock',
    ],
    'data': [
        'security/ir.model.access.csv',
        'wizards/bulk_update_purchase_views.xml',
        'wizards/bulk_update_picking_views.xml',
        'wizards/bulk_update_product_views.xml',
        'views/purchase_order_views.xml',
        'views/stock_picking_views.xml',
    ],
    'installable': True,
    'auto_install': False,
    'application': False,
}
