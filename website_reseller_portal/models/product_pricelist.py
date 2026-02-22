# -*- coding: utf-8 -*-
from odoo import models, fields


class ProductPricelist(models.Model):
    _inherit = 'product.pricelist'

    is_reseller_pricelist = fields.Boolean(
        string='Listino Rivenditori',
        default=False,
        help='Seleziona per identificare questo come listino dedicato ai rivenditori. '
             'Il primo listino con questo flag verrà assegnato automaticamente alle '
             'nuove registrazioni rivenditore.',
    )
