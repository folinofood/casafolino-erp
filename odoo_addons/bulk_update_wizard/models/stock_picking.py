# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import UserError


class StockPicking(models.Model):
    _inherit = 'stock.picking'

    def action_bulk_update_location(self):
        """Apre il wizard di aggiornamento massivo della posizione di destinazione."""
        active_ids = self.env.context.get('active_ids', self.ids)
        if not active_ids:
            raise UserError(_('Seleziona almeno un trasferimento.'))
        return {
            'name': _('Aggiornamento Massivo Posizione Destinazione'),
            'type': 'ir.actions.act_window',
            'res_model': 'bulk.update.picking.wizard',
            'view_mode': 'form',
            'target': 'new',
            'context': {
                'default_picking_ids': active_ids,
                'active_ids': active_ids,
                'active_model': 'stock.picking',
            },
        }
