# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import UserError
import logging

_logger = logging.getLogger(__name__)


class BulkUpdateProductWizard(models.TransientModel):
    """
    Wizard per l'aggiornamento massivo dei prodotti:
    route logistiche, magazzino di approvvigionamento, fornitore preferito, ecc.
    """
    _name = 'bulk.update.product.wizard'
    _description = 'Aggiornamento Massivo Prodotti'

    product_ids = fields.Many2many(
        comodel_name='product.template',
        string='Prodotti',
        required=True,
    )
    product_count = fields.Integer(
        string='Prodotti selezionati',
        compute='_compute_product_count',
    )

    # ── Campi aggiornabili ──────────────────────────────────────────────────

    update_routes = fields.Boolean(
        string='Aggiorna Route Logistiche',
        default=True,
    )
    route_ids = fields.Many2many(
        comodel_name='stock.route',
        string='Route',
        help='Sostituisce completamente le route del prodotto con quelle selezionate.',
    )

    update_categ = fields.Boolean(
        string='Aggiorna Categoria Interna',
        default=False,
    )
    categ_id = fields.Many2one(
        comodel_name='product.category',
        string='Categoria Interna',
    )

    update_uom = fields.Boolean(
        string='Aggiorna Unità di Misura',
        default=False,
    )
    uom_id = fields.Many2one(
        comodel_name='uom.uom',
        string='Unità di Misura',
    )

    update_uom_po = fields.Boolean(
        string='Aggiorna U.M. Acquisto',
        default=False,
    )
    uom_po_id = fields.Many2one(
        comodel_name='uom.uom',
        string='Unità di Misura Acquisto',
    )

    update_purchase_delay = fields.Boolean(
        string='Aggiorna Lead Time Acquisto (giorni)',
        default=False,
    )
    purchase_delay = fields.Integer(
        string='Lead Time Acquisto (giorni)',
        default=0,
    )

    update_responsible = fields.Boolean(
        string='Aggiorna Responsabile',
        default=False,
    )
    responsible_id = fields.Many2one(
        comodel_name='res.users',
        string='Responsabile Prodotto',
    )

    # ── Compute ────────────────────────────────────────────────────────────

    @api.depends('product_ids')
    def _compute_product_count(self):
        for rec in self:
            rec.product_count = len(rec.product_ids)

    # ── Azione principale ──────────────────────────────────────────────────

    def action_apply(self):
        self.ensure_one()

        if not self.product_ids:
            raise UserError(_('Seleziona almeno un prodotto.'))

        vals = {}
        if self.update_routes and self.route_ids:
            vals['route_ids'] = [(6, 0, self.route_ids.ids)]
        if self.update_categ and self.categ_id:
            vals['categ_id'] = self.categ_id.id
        if self.update_uom and self.uom_id:
            vals['uom_id'] = self.uom_id.id
        if self.update_uom_po and self.uom_po_id:
            vals['uom_po_id'] = self.uom_po_id.id
        if self.update_purchase_delay:
            vals['purchase_delay'] = self.purchase_delay
        if self.update_responsible and self.responsible_id:
            vals['responsible_id'] = self.responsible_id.id

        if not vals:
            raise UserError(_('Seleziona almeno un campo da aggiornare e assegna un valore.'))

        self.product_ids.write(vals)

        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'title': _('Aggiornamento completato'),
                'message': _(
                    '%(count)d prodotti aggiornati.',
                    count=len(self.product_ids),
                ),
                'type': 'success',
                'sticky': False,
            },
        }

    def action_cancel(self):
        return {'type': 'ir.actions.act_window_close'}
