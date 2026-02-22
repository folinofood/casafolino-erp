# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import UserError
import logging

_logger = logging.getLogger(__name__)


class BulkUpdatePurchaseWizard(models.TransientModel):
    """
    Wizard per l'aggiornamento massivo degli ordini di acquisto.
    Permette di modificare: magazzino di consegna, responsabile, modalità di pagamento
    anche su ordini già confermati o con merci già ricevute.
    """
    _name = 'bulk.update.purchase.wizard'
    _description = 'Aggiornamento Massivo Ordini di Acquisto'

    purchase_order_ids = fields.Many2many(
        comodel_name='purchase.order',
        string='Ordini di Acquisto',
        required=True,
    )
    order_count = fields.Integer(
        string='Numero ordini selezionati',
        compute='_compute_order_count',
    )

    # ── Campi aggiornabili ──────────────────────────────────────────────────

    update_picking_type = fields.Boolean(
        string='Aggiorna Magazzino / Tipo Operazione',
        default=True,
    )
    picking_type_id = fields.Many2one(
        comodel_name='stock.picking.type',
        string='Magazzino di Consegna (Tipo Operazione)',
        domain=[('code', '=', 'incoming')],
        help='Seleziona il tipo operazione (magazzino) dove devono arrivare le merci. '
             'Verrà aggiornato anche sui trasferimenti collegati.',
    )

    update_dest_location = fields.Boolean(
        string='Aggiorna Posizione di Destinazione sui Picking',
        default=False,
        help='Se attivo, aggiorna anche la posizione di destinazione sui trasferimenti '
             'di magazzino collegati agli ordini selezionati.',
    )
    dest_location_id = fields.Many2one(
        comodel_name='stock.location',
        string='Posizione Destinazione',
        domain=[('usage', 'in', ['internal', 'transit'])],
    )

    update_user = fields.Boolean(
        string='Aggiorna Responsabile Acquisti',
        default=False,
    )
    user_id = fields.Many2one(
        comodel_name='res.users',
        string='Responsabile Acquisti',
    )

    update_payment_term = fields.Boolean(
        string='Aggiorna Condizioni di Pagamento',
        default=False,
    )
    payment_term_id = fields.Many2one(
        comodel_name='account.payment.term',
        string='Condizioni di Pagamento',
    )

    update_incoterm = fields.Boolean(
        string='Aggiorna Incoterm',
        default=False,
    )
    incoterm_id = fields.Many2one(
        comodel_name='account.incoterms',
        string='Incoterm',
    )

    force_update_done = fields.Boolean(
        string='Forza aggiornamento su ordini completati (stato "Ricevuto")',
        default=False,
        help='Attenzione: se abilitato, modifica anche gli ordini in stato "Acquisto" o '
             '"Fatto" e i relativi trasferimenti già validati. '
             'Usare con cautela: le modifiche contabili potrebbero richiedere rettifiche manuali.',
    )

    # ── Anteprima ──────────────────────────────────────────────────────────

    preview_html = fields.Html(
        string='Anteprima modifiche',
        compute='_compute_preview_html',
        sanitize=False,
    )

    # ── Compute ────────────────────────────────────────────────────────────

    @api.depends('purchase_order_ids')
    def _compute_order_count(self):
        for rec in self:
            rec.order_count = len(rec.purchase_order_ids)

    @api.depends(
        'purchase_order_ids',
        'update_picking_type', 'picking_type_id',
        'update_dest_location', 'dest_location_id',
        'update_user', 'user_id',
        'update_payment_term', 'payment_term_id',
        'update_incoterm', 'incoterm_id',
        'force_update_done',
    )
    def _compute_preview_html(self):
        for rec in self:
            if not rec.purchase_order_ids:
                rec.preview_html = '<p class="text-muted">Nessun ordine selezionato.</p>'
                continue

            changes = rec._collect_changes()
            if not changes:
                rec.preview_html = (
                    '<p class="text-warning">'
                    '<i class="fa fa-exclamation-triangle"/> '
                    'Nessuna modifica selezionata.'
                    '</p>'
                )
                continue

            rows = ''
            for order in rec.purchase_order_ids:
                state_label = dict(order._fields['state'].selection).get(order.state, order.state)
                icon = '&#9888;' if order.state in ('done', 'purchase') else '&#8226;'
                rows += (
                    f'<tr>'
                    f'<td>{icon} {order.name}</td>'
                    f'<td>{order.partner_id.name}</td>'
                    f'<td><span class="badge badge-pill badge-secondary">{state_label}</span></td>'
                    f'</tr>'
                )

            changes_html = ''.join(
                f'<li><strong>{label}</strong>: {old} &rarr; <strong>{new}</strong></li>'
                for label, old, new in changes
            )

            rec.preview_html = f"""
            <div>
                <h5>Modifiche che verranno applicate:</h5>
                <ul>{changes_html}</ul>
                <h5>Ordini coinvolti ({len(rec.purchase_order_ids)}):</h5>
                <table class="table table-sm table-bordered">
                    <thead class="thead-light">
                        <tr>
                            <th>Ordine</th><th>Fornitore</th><th>Stato</th>
                        </tr>
                    </thead>
                    <tbody>{rows}</tbody>
                </table>
            </div>
            """

    # ── Helpers ────────────────────────────────────────────────────────────

    def _collect_changes(self):
        """Restituisce lista di (label, old_value_display, new_value_display) per l'anteprima."""
        self.ensure_one()
        changes = []
        if self.update_picking_type and self.picking_type_id:
            changes.append((_('Magazzino / Tipo Op.'), '—', self.picking_type_id.display_name))
        if self.update_dest_location and self.dest_location_id:
            changes.append((_('Posizione Destinazione'), '—', self.dest_location_id.complete_name))
        if self.update_user and self.user_id:
            changes.append((_('Responsabile'), '—', self.user_id.name))
        if self.update_payment_term and self.payment_term_id:
            changes.append((_('Condizioni Pagamento'), '—', self.payment_term_id.name))
        if self.update_incoterm and self.incoterm_id:
            changes.append((_('Incoterm'), '—', self.incoterm_id.name))
        return changes

    # ── Azione principale ──────────────────────────────────────────────────

    def action_apply(self):
        """Applica le modifiche agli ordini selezionati."""
        self.ensure_one()

        if not self._collect_changes():
            raise UserError(_('Seleziona almeno un campo da aggiornare e assegna un valore.'))

        updated_orders = 0
        updated_pickings = 0
        errors = []

        for order in self.purchase_order_ids:
            try:
                vals = {}

                # Magazzino / picking type
                if self.update_picking_type and self.picking_type_id:
                    vals['picking_type_id'] = self.picking_type_id.id

                # Responsabile
                if self.update_user and self.user_id:
                    vals['user_id'] = self.user_id.id

                # Condizioni pagamento
                if self.update_payment_term and self.payment_term_id:
                    vals['payment_term_id'] = self.payment_term_id.id

                # Incoterm
                if self.update_incoterm and self.incoterm_id:
                    vals['incoterm_id'] = self.incoterm_id.id

                if vals:
                    # write bypassa i check di stato di Odoo
                    order.write(vals)
                    updated_orders += 1

                # Aggiornamento picking collegati
                pickings_to_update = order.picking_ids
                if not self.force_update_done:
                    pickings_to_update = pickings_to_update.filtered(
                        lambda p: p.state not in ('done', 'cancel')
                    )

                picking_vals = {}
                if self.update_picking_type and self.picking_type_id:
                    picking_vals['picking_type_id'] = self.picking_type_id.id
                    picking_vals['location_dest_id'] = self.picking_type_id.default_location_dest_id.id

                if self.update_dest_location and self.dest_location_id:
                    picking_vals['location_dest_id'] = self.dest_location_id.id

                if picking_vals and pickings_to_update:
                    pickings_to_update.write(picking_vals)
                    # Aggiorna anche le move lines
                    if 'location_dest_id' in picking_vals:
                        pickings_to_update.mapped('move_ids').filtered(
                            lambda m: m.state not in ('done', 'cancel')
                        ).write({'location_dest_id': picking_vals['location_dest_id']})
                        pickings_to_update.mapped('move_line_ids').filtered(
                            lambda ml: ml.state not in ('done', 'cancel')
                        ).write({'location_dest_id': picking_vals['location_dest_id']})
                    updated_pickings += len(pickings_to_update)

                # Log nel chatter
                change_list = '\n'.join(
                    f'- {label}: {new}' for label, _, new in self._collect_changes()
                )
                order.message_post(
                    body=_(
                        'Aggiornamento massivo applicato da %(user)s:\n%(changes)s',
                        user=self.env.user.name,
                        changes=change_list,
                    ),
                    subtype_xmlid='mail.mt_note',
                )

            except Exception as e:
                _logger.error('Errore aggiornamento ordine %s: %s', order.name, e)
                errors.append(f'{order.name}: {e}')

        if errors:
            raise UserError(
                _('Alcuni ordini non sono stati aggiornati:\n') + '\n'.join(errors)
            )

        return {
            'type': 'ir.actions.client',
            'tag': 'display_notification',
            'params': {
                'title': _('Aggiornamento completato'),
                'message': _(
                    '%(orders)d ordini aggiornati, %(pickings)d trasferimenti aggiornati.',
                    orders=updated_orders,
                    pickings=updated_pickings,
                ),
                'type': 'success',
                'sticky': False,
            },
        }

    def action_cancel(self):
        return {'type': 'ir.actions.act_window_close'}
