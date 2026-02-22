# -*- coding: utf-8 -*-
from odoo import models, fields, api, _


class ResPartner(models.Model):
    _inherit = 'res.partner'

    # ── Campi rivenditore ────────────────────────────────────────────────────

    is_reseller = fields.Boolean(
        string='È un Rivenditore',
        default=False,
        tracking=True,
        help='Seleziona se questo partner è un rivenditore approvato',
    )
    reseller_state = fields.Selection(
        selection=[
            ('draft', 'In Attesa di Approvazione'),
            ('approved', 'Approvato'),
            ('rejected', 'Rifiutato'),
        ],
        string='Stato Rivenditore',
        tracking=True,
        index=True,
    )

    # ── Relazione con le richieste ───────────────────────────────────────────

    reseller_application_ids = fields.One2many(
        'reseller.application',
        'partner_id',
        string='Richieste Rivenditore',
    )
    reseller_application_count = fields.Integer(
        string='Nr. Richieste',
        compute='_compute_reseller_application_count',
    )

    @api.depends('reseller_application_ids')
    def _compute_reseller_application_count(self):
        for partner in self:
            partner.reseller_application_count = len(partner.reseller_application_ids)

    # ── Metodi helper ────────────────────────────────────────────────────────

    def is_approved_reseller(self):
        """Restituisce True se il partner è un rivenditore approvato."""
        return self.is_reseller and self.reseller_state == 'approved'

    def action_view_reseller_applications(self):
        return {
            'type': 'ir.actions.act_window',
            'name': _('Richieste Rivenditore'),
            'res_model': 'reseller.application',
            'view_mode': 'list,form',
            'domain': [('partner_id', '=', self.id)],
            'context': {'default_partner_id': self.id},
        }


class ResUsers(models.Model):
    _inherit = 'res.users'

    @property
    def is_approved_reseller(self):
        """Proprietà comoda per i template QWeb."""
        return (
            self.partner_id.is_reseller
            and self.partner_id.reseller_state == 'approved'
        )

    @property
    def is_pending_reseller(self):
        """Proprietà comoda per i template QWeb."""
        return (
            self.partner_id.is_reseller
            and self.partner_id.reseller_state == 'draft'
        )
