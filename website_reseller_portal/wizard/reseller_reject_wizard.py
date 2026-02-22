# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import UserError


class ResellerRejectWizard(models.TransientModel):
    _name = 'reseller.reject.wizard'
    _description = 'Wizard Rifiuto Richiesta Rivenditore'

    application_id = fields.Many2one(
        'reseller.application',
        string='Richiesta',
        required=True,
        ondelete='cascade',
    )
    rejection_reason = fields.Text(
        string='Motivo del Rifiuto',
        required=True,
        help='Questo testo verrà incluso nell\'email inviata al richiedente',
    )

    def action_confirm_reject(self):
        """Rifiuta la richiesta e invia la notifica email."""
        for wizard in self:
            app = wizard.application_id
            if app.state != 'draft':
                raise UserError(_("Solo le richieste in attesa possono essere rifiutate."))

            app.write({
                'state': 'rejected',
                'rejection_reason': wizard.rejection_reason,
            })

            # Aggiorna lo stato del partner se già creato
            if app.partner_id:
                app.partner_id.write({'reseller_state': 'rejected'})

            # Invia email di rifiuto
            template = self.env.ref(
                'website_reseller_portal.mail_template_reseller_rejected',
                raise_if_not_found=False,
            )
            if template:
                template.sudo().send_mail(app.id, force_send=True)

        return {'type': 'ir.actions.act_window_close'}
