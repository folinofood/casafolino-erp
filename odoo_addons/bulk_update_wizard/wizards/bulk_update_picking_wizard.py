# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import UserError
import logging

_logger = logging.getLogger(__name__)


class BulkUpdatePickingWizard(models.TransientModel):
    """
    Wizard per l'aggiornamento massivo dei trasferimenti di magazzino (stock.picking).
    Utile per correggere il magazzino/posizione di destinazione dopo la ricezione.
    """
    _name = 'bulk.update.picking.wizard'
    _description = 'Aggiornamento Massivo Trasferimenti Magazzino'

    picking_ids = fields.Many2many(
        comodel_name='stock.picking',
        string='Trasferimenti',
        required=True,
    )
    picking_count = fields.Integer(
        string='Trasferimenti selezionati',
        compute='_compute_picking_count',
    )

    # ── Campi aggiornabili ──────────────────────────────────────────────────

    update_location_dest = fields.Boolean(
        string='Aggiorna Posizione Destinazione',
        default=True,
    )
    location_dest_id = fields.Many2one(
        comodel_name='stock.location',
        string='Nuova Posizione Destinazione',
        domain=[('usage', 'in', ['internal', 'transit'])],
    )

    update_location_src = fields.Boolean(
        string='Aggiorna Posizione Sorgente',
        default=False,
    )
    location_id = fields.Many2one(
        comodel_name='stock.location',
        string='Nuova Posizione Sorgente',
        domain=[('usage', 'in', ['internal', 'supplier', 'transit'])],
    )

    update_picking_type = fields.Boolean(
        string='Aggiorna Tipo Operazione (Magazzino)',
        default=False,
    )
    picking_type_id = fields.Many2one(
        comodel_name='stock.picking.type',
        string='Tipo Operazione',
    )

    update_scheduled_date = fields.Boolean(
        string='Aggiorna Data Pianificata',
        default=False,
    )
    scheduled_date = fields.Datetime(
        string='Nuova Data Pianificata',
    )

    include_done = fields.Boolean(
        string='Includi trasferimenti già completati (stato "Fatto")',
        default=False,
        help='Se attivo, aggiorna anche i trasferimenti già validati. '
             'Utile per correzioni retroattive di magazzino.',
    )

    # ── Compute ────────────────────────────────────────────────────────────

    @api.depends('picking_ids')
    def _compute_picking_count(self):
        for rec in self:
            rec.picking_count = len(rec.picking_ids)

    # ── Azione principale ──────────────────────────────────────────────────

    def action_apply(self):
        self.ensure_one()

        vals = {}
        if self.update_location_dest and self.location_dest_id:
            vals['location_dest_id'] = self.location_dest_id.id
        if self.update_location_src and self.location_id:
            vals['location_id'] = self.location_id.id
        if self.update_picking_type and self.picking_type_id:
            vals['picking_type_id'] = self.picking_type_id.id
        if self.update_scheduled_date and self.scheduled_date:
            vals['scheduled_date'] = self.scheduled_date

        if not vals:
            raise UserError(_('Seleziona almeno un campo da aggiornare e assegna un valore.'))

        pickings = self.picking_ids
        if not self.include_done:
            pickings = pickings.filtered(lambda p: p.state != 'cancel')

        if not pickings:
            raise UserError(_('Nessun trasferimento valido da aggiornare.'))

        pickings.write(vals)

        # Aggiorna le move lines per posizione destinazione
        if 'location_dest_id' in vals or 'location_id' in vals:
            for picking in pickings:
                move_vals = {}
                if 'location_dest_id' in vals:
                    move_vals['location_dest_id'] = vals['location_dest_id']
                if 'location_id' in vals:
                    move_vals['location_id'] = vals['location_id']

                if picking.state != 'done':
                    picking.move_ids.write(move_vals)
                    picking.move_line_ids.write(move_vals)

        # Log nel chatter
        for picking in pickings:
            change_parts = []
            if self.update_location_dest and self.location_dest_id:
                change_parts.append(f'Destinazione: {self.location_dest_id.complete_name}')
            if self.update_location_src and self.location_id:
                change_parts.append(f'Sorgente: {self.location_id.complete_name}')
            if self.update_picking_type and self.picking_type_id:
                change_parts.append(f'Tipo Operazione: {self.picking_type_id.display_name}')
            if self.update_scheduled_date and self.scheduled_date:
                change_parts.append(f'Data Pianificata: {self.scheduled_date}')

            picking.message_post(
                body=_(
                    'Aggiornamento massivo da %(user)s: %(changes)s',
                    user=self.env.user.name,
                    changes=', '.join(change_parts),
                ),
                subtype_xmlid='mail.mt_note',
            )

        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'title': _('Aggiornamento completato'),
                'message': _(
                    '%(count)d trasferimenti aggiornati.',
                    count=len(pickings),
                ),
                'type': 'success',
                'sticky': False,
            },
        }

    def action_cancel(self):
        return {'type': 'ir.actions.act_window_close'}
