# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import UserError


class PurchaseOrder(models.Model):
    _inherit = 'purchase.order'

    def action_bulk_update_warehouse(self):
        """Apre il wizard di aggiornamento massivo del magazzino di consegna."""
        active_ids = self.env.context.get('active_ids', self.ids)
        if not active_ids:
            raise UserError(_('Seleziona almeno un ordine di acquisto.'))
        return {
            'name': _('Aggiornamento Massivo Magazzino di Consegna'),
            'type': 'ir.actions.act_window',
            'res_model': 'bulk.update.purchase.wizard',
            'view_mode': 'form',
            'target': 'new',
            'context': {
                'default_purchase_order_ids': active_ids,
                'active_ids': active_ids,
                'active_model': 'purchase.order',
            },
        }
